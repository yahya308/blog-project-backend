import { z } from "zod";

const imageQuerySchema = z.string().trim().min(3).max(120)
  .describe("Konuyu temsil eden somut bir sahne için 2–6 kelimelik İngilizce Pexels sorgusu; URL değil.");

export function createBlogDraftSchema(categoryIds: string[]) {
  return z.object({
    title: z.string().trim().min(5).max(160).describe("Kısa, doğal Türkçe blog başlığı."),
    excerpt: z.string().trim().min(30).max(500).describe("Yalnızca yazıyı özetleyen Türkçe kısa açıklama."),
    contentHtml: z.string().trim().min(80).max(60000).describe("Kullanıcının konusuna sadık HTML gövdesi; p paragrafları, gerektiğinde h2/h3. h1, img ve Markdown kod çiti yok."),
    coverImageQuery: imageQuerySchema,
    contentImages: z.array(z.object({
      query: imageQuerySchema,
      afterParagraph: z.number().int().min(1).max(100).describe("Görselin ekleneceği mevcut p paragrafının 1'den başlayan sırası."),
    }).strict()).max(2).describe("Kısa yazıda bir, uzun yazıda en fazla iki içerik görseli. Gerekmiyorsa boş dizi."),
    seoTitle: z.string().trim().min(10).max(70).describe("Yazıyla aynı konuyu anlatan doğal Türkçe SEO başlığı."),
    seoDescription: z.string().trim().min(50).max(180).describe("Yazıda bulunmayan iddialar eklemeyen Türkçe SEO açıklaması."),
    seoKeywords: z.array(z.string().trim().min(1).max(60)).min(3).max(12)
      .describe("Yalnızca yazının konusuyla ilgili anahtar kelimeler."),
    categoryIds: z.array(z.enum(categoryIds as [string, ...string[]])).min(1).max(3)
      .describe("Öncelikle en uygun tek kategori; yalnızca içerik gerektiriyorsa ek kategoriler."),
  }).strict();
}
