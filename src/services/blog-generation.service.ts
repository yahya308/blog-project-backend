import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { sanitizeBlogHtml } from "../utils/sanitizeBlogHtml.js";
import { findPexelsCoverImage } from "./pexels.service.js";

interface BlogGenerationCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

interface GenerateBlogDraftInput {
  prompt: string;
  categories: BlogGenerationCategory[];
}

const ai = new GoogleGenAI({});

export const generateBlogDraftWithAi = async ({
  prompt,
  categories,
}: GenerateBlogDraftInput) => {
  if (categories.length === 0) {
    throw new Error("Blog üretimi için kullanılabilecek kategori bulunamadı.");
  }

  const validCategoryIds = categories.map((category) => category.id);

  const generatedBlogDraftSchema = z
    .object({
      title: z.string().trim().min(5).max(160),

      excerpt: z.string().trim().min(30).max(500),

      contentHtml: z.string().trim().min(500).max(60000),

      coverImageQuery: z.string().trim().min(3).max(120),

      seoTitle: z.string().trim().min(10).max(70),

      seoDescription: z.string().trim().min(50).max(180),

      seoKeywords: z.array(z.string().trim().min(1).max(60)).min(3).max(12),

      categoryIds: z
        .array(
          z
            .string()
            .uuid()
            .refine((categoryId) => validCategoryIds.includes(categoryId), {
              message: "Gemini geçersiz bir kategori ID değeri döndürdü.",
            }),
        )
        .min(1)
        .max(3),
    })
    .strict();

  const draftJsonSchema = {
    type: "object",

    properties: {
      title: {
        type: "string",
        description:
          "Blog yazısının doğal, açıklayıcı ve dikkat çekici Türkçe başlığı.",
      },

      excerpt: {
        type: "string",
        description:
          "Blog kartlarında ve liste sayfalarında gösterilecek, yazının konusunu özetleyen 30 ile 500 karakter arasında doğal bir Türkçe kısa açıklama.",
      },

      contentHtml: {
        type: "string",
        description:
          "Blog yazısının UEditor ile uyumlu, semantik ve geçerli HTML içeriği. Markdown veya ters tırnak kullanma. Tüm etiketleri doğru açıp kapat. Kod örneklerini pre ve code içerisinde, HTML karakterlerini escape ederek oluştur. h1 ve harici img etiketi kullanma.",
        minLength: 500,
        maxLength: 60000,
      },

      coverImageQuery: {
        type: "string",
        description:
          "Blogun kapak görselini bulmak için kullanılacak, 2 ile 8 kelime arasında somut ve görsel olarak anlamlı İngilizce arama sorgusu.",
      },

      seoTitle: {
        type: "string",
        description:
          "Arama motorlarında gösterilecek, doğal ve en fazla 70 karakterlik Türkçe SEO başlığı.",
      },

      seoDescription: {
        type: "string",
        description:
          "Arama sonuçlarında gösterilecek, 50 ile 180 karakter arasında doğal bir Türkçe SEO açıklaması.",
      },

      seoKeywords: {
        type: "array",
        description:
          "Blog yazısıyla ilgili 3 ile 12 arasında Türkçe SEO anahtar kelimesi veya kısa kelime grubu.",

        items: {
          type: "string",
        },

        minItems: 3,
        maxItems: 12,
      },

      categoryIds: {
        type: "array",
        description:
          "Yazıya uygun kategorilerin ID değerleri. Yalnızca verilen mevcut kategori ID değerlerinden seçim yap.",

        items: {
          type: "string",
          enum: validCategoryIds,
        },

        minItems: 1,
        maxItems: 3,
      },
    },

    required: [
      "title",
      "excerpt",
      "contentHtml",
      "coverImageQuery",
      "seoTitle",
      "seoDescription",
      "seoKeywords",
      "categoryIds",
    ],

    additionalProperties: false,
  };

  const interaction = await ai.interactions.create({
    model: "gemini-3.6-flash",

    input: `
Aşağıdaki kullanıcı isteğine uygun Türkçe bir blog taslağı hazırla.

Kullanıcı isteği:
${prompt}

Kullanabileceğin kategoriler:
${JSON.stringify(categories, null, 2)}

Kurallar:
- Başlık Türkçe, doğal, açıklayıcı ve dikkat çekici olsun.
- Başlık 5 ile 160 karakter arasında olsun.
- Slug üretme. Slug uygulama tarafından otomatik oluşturulacak.

- excerpt alanı yazının konusunu özetleyen doğal bir Türkçe metin olsun.
- excerpt alanı 30 ile 500 karakter arasında olsun.

- contentHtml alanında Markdown değil, geçerli HTML üret.
- Ana sayfa başlığı ayrıca gösterileceği için h1 etiketi kullanma.
- Bölümleri h2 ve gerekiyorsa h3 etiketleriyle oluştur.
- Paragrafları p etiketiyle yaz.
- Gerektiğinde ul, ol, li ve blockquote etiketlerini kullan.
- Teknik kod örneklerini pre ve code etiketleri içerisinde oluştur.
- Linklerde a etiketi kullan.
- İçerik kapsamlı, öğretici, doğal ve tekrar etmeyen bir yapıda olsun.
- Kullanıcı uzunluk belirtmediyse yaklaşık 900 ile 1400 kelime arasında içerik üret.
- script, iframe, style, form, input veya JavaScript event attribute'ları kullanma.

- coverImageQuery alanında URL üretme.
- coverImageQuery İngilizce bir görsel arama sorgusu olsun.
- coverImageQuery 2 ile 8 kelime arasında olsun.
- Sorgu somut ve görsel olarak anlamlı olsun.
- Sorguya image, photo, stock photo veya herhangi bir site adı ekleme.

- seoTitle doğal ve arama sonucu için uygun olsun.
- seoTitle en fazla 70 karakter olsun.
- seoDescription 50 ile 180 karakter arasında olsun.
- SEO başlığı ve açıklamasında yapay anahtar kelime doldurma kullanma.
- SEO anahtar kelimeleri yalnızca kelime veya kısa kelime grupları olsun.
- En az 3, en fazla 12 SEO anahtar kelimesi seç.

- Yazıya uygun olması hâlinde birden fazla kategori seçebilirsin.
- En az 1, en fazla 3 kategori seç.
- categoryIds alanında yalnızca yukarıda verilen kategorilerin gerçek ID değerlerini kullan.
- Konuyla ilgisiz kategorileri seçme.
- Nuxt hakkında yazarken $fetch ve useFetch davranışlarını birbirine eşitleme. SSR sırasında doğrudan $fetch gelen kullanıcı cookie ve header değerlerini otomatik olarak aktarmaz. Relative URL kullanan useFetch ise useRequestFetch üzerinden izin verilen header ve cookie değerlerini aktarabilir. Harici API isteklerinde gerekli header değerlerinin kontrollü şekilde açıkça iletilmesi gerektiğini belirt.

- Teknik konularda doğruluğu akıcılıktan daha önemli kabul et.
- Kullanıcının belirttiği teknoloji ve sürüm bilgilerine sadık kal.
- Kullanıcı sürüm belirtmediyse Nuxt içeriklerini güncel Nuxt 4 davranışlarına göre oluştur; Nuxt 3 ile farklılık varsa açıkça belirt.
- Nuxt kodlarında production kontrolü için import.meta.prod kullanma. Gerektiğinde !import.meta.dev kullan.
- Nuxt hakkında yazarken $fetch ve useFetch davranışlarını aynıymış gibi anlatma.
- SSR sırasında doğrudan kullanılan $fetch, gelen kullanıcının cookie ve request header değerlerini harici API'ye otomatik olarak aktarmaz.
- Sunucuda relative URL ile kullanılan useFetch, useRequestFetch üzerinden aktarılması güvenli olan cookie ve header değerlerini dahili Nuxt endpoint'ine iletebilir.
- Tarayıcıdan farklı bir origin üzerindeki backend'e cookie tabanlı istek gönderilirken credentials: 'include', uygun CORS ayarları ve cookie kapsam ayarlarının gerekebileceğini belirt.
- useRequestHeaders kullanıldığında bütün header değerlerini kontrolsüz aktarma; yalnızca gerekli header değerlerini seç.
- Route middleware'i gerçek backend yetkilendirmesi gibi gösterme.
- Route middleware'in sayfa yönlendirmesi ve kullanıcı deneyimi için kullanıldığını; gerçek JWT, session, kullanıcı ve rol doğrulamasının backend endpoint'lerinde yapılması gerektiğini belirt.
- Cookie'nin veya token'ın yalnızca mevcut olması kullanıcıyı yetkili kabul etmek için yeterli değildir.
- Kimlik doğrulama token'larını HttpOnly cookie'de saklamayı öner; HttpOnly cookie'nin istemci JavaScript'i tarafından okunamayacağını belirt.
- HttpOnly auth cookie oluşturma ve silme işlemlerini backend veya server route katmanında göster.
- SameSite özelliğinin CSRF saldırılarını tamamen engellediğini söyleme; CSRF riskini azaltan savunmalardan biri olduğunu belirt.
- Kod örnekleri gerçekçi, çalışabilir ve açıklanan mekanizmayla uyumlu olsun.
- Kod örneklerinde yalnızca üç nokta içeren boş placeholder blokları üretme.
- Tanımlanmamış yardımcı fonksiyon kullanılıyorsa bunun uygulamaya özel örnek fonksiyon olduğunu açıkça belirt.
- contentHtml içerisinde Markdown kod çiti veya ters tırnak kullanma.
- Kodları yalnızca pre ve code etiketleri içerisinde oluştur.
- Kod içerisindeki HTML karakterlerini güvenli biçimde escape et. Örneğin < karakterini &lt; ve > karakterini &gt; olarak yaz.
- Üretilen bütün HTML etiketlerini doğru sırada aç ve kapat.
- Bozuk, yarım veya metne dönüşmüş HTML etiketi üretme. Örneğin blockquote&gt; gibi bozuk ifadeler kullanma.
- contentHtml içerisinde h1 kullanma; ana başlık uygulama tarafından ayrıca gösterilecek.
- Başlık hiyerarşisini h2 ve h3 ile mantıklı biçimde kur.
- Paragrafları doğrudan metin olarak bırakma; p etiketi içerisinde oluştur.
- Kaynak doğruluğundan emin olunmayan URL, dokümantasyon bağlantısı veya görsel URL'si uydurma.
- contentHtml içerisinde img etiketi veya harici görsel URL'si üretme. Kapak görseli ayrı Pexels servisi tarafından belirlenecek.
- SEO başlığı ile yazı başlığının anlamını tutarlı tut; yalnızca anahtar kelime eklemek için başlığı yapay biçimde değiştirme.
    `.trim(),

    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: draftJsonSchema,
    },
  });

  if (!interaction.output_text) {
    throw new Error("Gemini boş cevap döndürdü.");
  }

  const parsedJson: unknown = JSON.parse(interaction.output_text);

  const validationResult = generatedBlogDraftSchema.safeParse(parsedJson);

  if (!validationResult.success) {
    console.error(
      "Gemini response validation error:",
      validationResult.error.flatten(),
    );

    throw new Error("Gemini beklenen blog taslağı formatını döndürmedi.");
  }

  const sanitizedContentHtml = sanitizeBlogHtml(
    validationResult.data.contentHtml,
  );

  if (sanitizedContentHtml.trim().length < 500) {
    throw new Error(
      "Gemini içeriği temizlendikten sonra yeterli uzunlukta değil.",
    );
  }
  let coverImageUrl: string | null = null;

  try {
    const coverImage = await findPexelsCoverImage(
      validationResult.data.coverImageQuery,
    );

    coverImageUrl = coverImage?.imageUrl ?? null;
  } catch (error) {
    console.error("Pexels kapak görseli alınamadı:", error);
  }

  return {
    ...validationResult.data,
    contentHtml: sanitizedContentHtml,
    coverImageUrl,
  };
};
