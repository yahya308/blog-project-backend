import { z } from "zod";

const pexelsPageUrl = z.string().url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && ["pexels.com", "www.pexels.com"].includes(url.hostname)
    && !url.username && !url.password && !url.port;
});

const pexelsPhotoSchema = z.object({
  id: z.number().int().positive(),
  url: pexelsPageUrl,
  photographer: z.string().trim().min(1),
  photographer_url: pexelsPageUrl,
  alt: z.string(),
  src: z.object({
    landscape: z.string().url().refine((value) => {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "images.pexels.com"
        && !url.username && !url.password && !url.port;
    }),
  }),
});

export interface PexelsCoverImage {
  id: number;
  imageUrl: string;
  alt: string;
  pexelsUrl: string;
  photographer: string;
  photographerUrl: string;
}

const queryStopWords = new Set(["a", "an", "the", "and", "or", "of", "in", "on", "at", "with", "for", "to", "photo", "image", "stock"]);

function searchTerms(value: string): string[] {
  return [...new Set((value.toLowerCase().match(/[a-z]+/g) || [])
    .filter((word) => word.length > 2 && !queryStopWords.has(word))
    .map((word) => word.length > 5 && word.endsWith("ing")
      ? word.slice(0, -3)
      : word.length > 4 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word))];
}

// Compare descriptions instead of blindly taking the first search result.
// If there is no useful textual match, leave the image empty.
export function selectPexelsImage(
  photos: PexelsCoverImage[],
  query: string,
  excludedIds: Set<number> = new Set(),
): PexelsCoverImage | null {
  const terms = searchTerms(query);
  if (!terms.length) return null;

  const ranked = photos
    .filter((photo) => !excludedIds.has(photo.id))
    .map((photo, index) => {
      const description = new Set(searchTerms(photo.alt + " " + new URL(photo.pexelsUrl).pathname));
      const score = terms.filter((term) => description.has(term)).length;
      return { photo, score, index };
    })
    .filter(({ score }) => score >= Math.ceil(terms.length / 2))
    .sort((a, b) => b.score - a.score || a.index - b.index);

  return ranked[0]?.photo ?? null;
}

export async function searchPexelsImages(query: string): Promise<PexelsCoverImage[]> {
  const apiKey = process.env.PEXELS_API_KEY?.trim();
  if (!apiKey) throw new Error("PEXELS_API_KEY tanımlı değil.");

  const normalizedQuery = query.trim().slice(0, 120);
  if (!normalizedQuery) throw new Error("Pexels arama sorgusu boş olamaz.");

  const url = new URL("https://api.pexels.com/v1/search");
  url.searchParams.set("query", normalizedQuery);
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("locale", "en-US");
  url.searchParams.set("per_page", "12");

  const response = await fetch(url, {
    headers: { Authorization: apiKey },
    signal: AbortSignal.timeout(8000),
  });
  // Do not propagate provider response bodies (or credentials) into logs.
  if (!response.ok) throw new Error("Pexels isteği başarısız: HTTP " + response.status);

  const data = z.object({ photos: z.array(z.unknown()) }).parse(await response.json());
  return data.photos.flatMap((photo) => {
    const result = pexelsPhotoSchema.safeParse(photo);
    if (!result.success) return [];
    const valid = result.data;
    return [{
      id: valid.id,
      imageUrl: valid.src.landscape,
      alt: valid.alt.trim(),
      pexelsUrl: valid.url,
      photographer: valid.photographer,
      photographerUrl: valid.photographer_url,
    }];
  });
}
