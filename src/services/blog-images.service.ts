import { sanitizeBlogHtml } from "../utils/sanitizeBlogHtml.js";
import { searchPexelsImages, selectPexelsImage, type PexelsCoverImage } from "./pexels.service.js";

interface DraftImagePlan {
  contentHtml: string;
  coverImageQuery: string;
  contentImages: { query: string; afterParagraph: number }[];
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function imageCredit(photo: PexelsCoverImage, label: string): string {
  return `<p><em>${label} · Fotoğraf: <a href="${escapeHtml(photo.photographerUrl)}">${escapeHtml(photo.photographer)}</a> / <a href="${escapeHtml(photo.pexelsUrl)}">Pexels</a>.</em></p>`;
}

export async function addPexelsImagesToDraft({ contentHtml, coverImageQuery, contentImages }: DraftImagePlan) {
  const warnings: string[] = [];
  if (!process.env.PEXELS_API_KEY?.trim()) {
    return {
      contentHtml,
      coverImageUrl: null,
      warnings: ["Taslak oluşturuldu; PEXELS_API_KEY tanımlı olmadığı için görseller eklenemedi."],
    };
  }

  const paragraphCount = [...contentHtml.matchAll(/<p>[\s\S]*?<\/p>/g)].length;
  const usedParagraphs = new Set<number>();
  const plans = contentImages.slice(0, 2).filter(({ afterParagraph }) => {
    if (afterParagraph < 1 || afterParagraph > paragraphCount || usedParagraphs.has(afterParagraph)) {
      warnings.push("Bir içerik görselinin konumu uygun olmadığı için bu görsel atlandı.");
      return false;
    }
    usedParagraphs.add(afterParagraph);
    return true;
  });
  const queryKey = (query: string) => query.trim().toLowerCase();
  const queries = [...new Set([coverImageQuery, ...plans.map((plan) => plan.query)].map(queryKey))];
  const searches = await Promise.allSettled(queries.map(searchPexelsImages));
  const results = new Map(queries.map((query, index) => {
    const result = searches[index]!;
    return [query, result.status === "fulfilled" ? result.value : []] as const;
  }));

  if (searches.some((result) => result.status === "rejected")) {
    warnings.push("Pexels'e erişilemediği için bazı görseller eklenemedi. Taslak metni hazır; yeniden deneyebilirsiniz.");
  }

  const usedIds = new Set<number>();
  const select = (query: string) => {
    const photo = selectPexelsImage(results.get(queryKey(query)) || [], query, usedIds);
    if (photo) usedIds.add(photo.id);
    return photo;
  };

  const cover = select(coverImageQuery);
  if (!cover) warnings.push("Konuya uygun kapak görseli bulunamadı; kapak alanını elle doldurabilirsiniz.");

  const insertions = new Map<number, string>();
  for (const plan of plans) {
    const photo = select(plan.query);
    if (!photo) {
      warnings.push("Bir içerik görseli için uygun, farklı bir Pexels sonucu bulunamadı; metin korundu.");
      continue;
    }
    // UEditor supports image blocks and paragraphs; figure/figcaption would be
    // discarded by its default schema when the author edits the draft.
    insertions.set(plan.afterParagraph,
      `<img src="${escapeHtml(photo.imageUrl)}" alt="${escapeHtml(photo.alt || "Temsili görsel")}" width="1200" height="627" loading="lazy">`
      + imageCredit(photo, "Temsili görsel"));
  }

  let paragraph = 0;
  const illustratedHtml = contentHtml.replace(/<p>[\s\S]*?<\/p>/g, (match) => {
    paragraph++;
    return match + (insertions.get(paragraph) || "");
  });

  return {
    contentHtml: sanitizeBlogHtml(illustratedHtml + (cover ? imageCredit(cover, "Kapak görseli (temsili)") : "")),
    coverImageUrl: cover?.imageUrl ?? null,
    warnings: [...new Set(warnings)],
  };
}
