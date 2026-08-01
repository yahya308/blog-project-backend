import { z } from "zod";

/*
 * Pexels API'den kullanacağımız alanların çalışma zamanı şeması.
 *
 * API response'undaki bütün alanları tanımlamıyoruz.
 * Yalnızca uygulamamızın gerçekten ihtiyaç duyduğu alanları alıyoruz.
 */
const pexelsSearchResponseSchema = z.object({
  photos: z.array(
    z.object({
      id: z.number(),

      url: z.string().url(),

      photographer: z.string().trim().min(1),

      photographer_url: z.string().url(),

      alt: z.string(),

      src: z.object({
        landscape: z.string().url(),
      }),
    }),
  ),
});

/*
 * Uygulamanın geri kalanına döndüreceğimiz temiz veri tipi.
 *
 * Pexels'in snake_case alanlarını burada camelCase'e çeviriyoruz.
 */
export interface PexelsCoverImage {
  imageUrl: string;
  alt: string;
  pexelsUrl: string;
  photographer: string;
  photographerUrl: string;
}

/*
 * Gemini'nin ürettiği İngilizce arama sorgusunu Pexels'e gönderir.
 *
 * Fotoğraf bulunursa metadata ile beraber döndürür.
 * Sonuç bulunamazsa null döndürür.
 */
export const findPexelsCoverImage = async (
  query: string,
): Promise<PexelsCoverImage | null> => {
  const apiKey = process.env.PEXELS_API_KEY;

  if (!apiKey) {
    throw new Error("PEXELS_API_KEY environment variable tanımlı değil.");
  }

  const normalizedQuery = query.trim();

  if (normalizedQuery === "") {
    throw new Error("Pexels görsel arama sorgusu boş olamaz.");
  }

  /*
   * URL ve query parametrelerini string birleştirerek değil,
   * URL API ile güvenli şekilde oluşturuyoruz.
   */
  const url = new URL("https://api.pexels.com/v1/search");

  url.searchParams.set("query", normalizedQuery);

  url.searchParams.set("orientation", "landscape");

  url.searchParams.set("per_page", "1");

  const response = await fetch(url, {
    method: "GET",

    headers: {
      Authorization: apiKey,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();

    throw new Error(
      `Pexels API isteği başarısız oldu. ` +
        `HTTP ${response.status}: ${errorBody}`,
    );
  }

  /*
   * Harici API'den gelen veriyi doğrudan güvenilir kabul etmiyoruz.
   */
  const responseJson: unknown = await response.json();

  const validationResult = pexelsSearchResponseSchema.safeParse(responseJson);

  if (!validationResult.success) {
    console.error(
      "Pexels response validation error:",
      validationResult.error.flatten(),
    );

    throw new Error("Pexels beklenen response formatını döndürmedi.");
  }

  const firstPhoto = validationResult.data.photos[0];

  if (!firstPhoto) {
    return null;
  }

  return {
    imageUrl: firstPhoto.src.landscape,

    alt: firstPhoto.alt.trim() || normalizedQuery,

    pexelsUrl: firstPhoto.url,

    photographer: firstPhoto.photographer,

    photographerUrl: firstPhoto.photographer_url,
  };
};
