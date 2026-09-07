import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { sanitizeBlogHtml } from "../utils/sanitizeBlogHtml.js";
import { blogDraftSystemInstruction } from "./blog-generation.prompt.js";
import { createBlogDraftSchema } from "./blog-generation.schema.js";
import { addPexelsImagesToDraft } from "./blog-images.service.js";

interface BlogGenerationCategory {
  id: string;
  name: string;
}

interface GenerateBlogDraftInput {
  prompt: string;
  categories: BlogGenerationCategory[];
}

export class BlogGenerationError extends Error {
  constructor(message: string, public readonly statusCode = 502) {
    super(message);
    this.name = "BlogGenerationError";
  }
}

function generationError(error: unknown): BlogGenerationError {
  const status = error && typeof error === "object" && "status" in error
    ? Number(error.status)
    : undefined;

  const invalidKey = status === 400 && error instanceof Error
    && /API_KEY_INVALID|API key not valid|invalid api key/i.test(error.message);
  if (status === 401 || status === 403 || invalidKey) {
    return new BlogGenerationError(
      "Gemini API anahtarı doğrulanamadı. Sunucudaki GEMINI_API_KEY değerini ve API erişimini kontrol edin.",
      503,
    );
  }
  if (status === 429) {
    return new BlogGenerationError(
      "Gemini kullanım kotası veya istek sınırına ulaşıldı. Biraz sonra yeniden deneyin; sorun sürerse API kotasını kontrol edin.",
      503,
    );
  }
  if (status === 404) {
    return new BlogGenerationError(
      "Yapılandırılan Gemini modeline erişilemiyor. Sunucudaki GEMINI_MODEL değerini kontrol edin.",
      503,
    );
  }
  if (error instanceof Error && /timeout|abort/i.test(error.name + error.message)) {
    return new BlogGenerationError("AI yanıtı zaman aşımına uğradı. Lütfen yeniden deneyin.", 504);
  }
  return new BlogGenerationError("Gemini şu anda yanıt veremiyor. Lütfen yeniden deneyin.");
}

export const generateBlogDraftWithAi = async ({
  prompt,
  categories,
}: GenerateBlogDraftInput) => {
  if (categories.length === 0) {
    throw new BlogGenerationError("Blog üretimi için önce bir kategori oluşturun.", 400);
  }

  // Read at request time, with an explicit preference for the Gemini key.
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey) {
    throw new BlogGenerationError("Sunucuda GEMINI_API_KEY tanımlı değil.", 503);
  }
  const ai = new GoogleGenAI({ apiKey });
  const schema = createBlogDraftSchema(categories.map((category) => category.id));
  const responseSchema = z.toJSONSchema(schema);
  let repairIssues: string[] = [];

  // Retry malformed output once, without retrying quota or credential failures.
  for (let attempt = 0; attempt < 2; attempt++) {
    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.6-flash",
      store: false,
      system_instruction: blogDraftSystemInstruction,
      input: JSON.stringify({
        request: prompt.trim(),
        // Category metadata is a selection list, not article subject matter.
        availableCategories: categories.map(({ id, name }) => ({ id, name })),
        ...(repairIssues.length ? { validationFeedback: repairIssues } : {}),
      }),
      generation_config: { max_output_tokens: 12000 },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: responseSchema,
      },
    }, { timeout_ms: 60000, maxRetries: 0 }).catch((error: unknown) => {
      throw generationError(error);
    });

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(interaction.output_text || "");
    } catch {
      repairIssues = ["Yanıt boş veya geçerli JSON değil. Şemaya uygun eksiksiz bir JSON nesnesi üret."];
      continue;
    }

    const result = schema.safeParse(parsedJson);
    if (!result.success) {
      repairIssues = result.error.issues.map((issue) => issue.path.join(".") + ": " + issue.message);
      continue;
    }

    // The model supplies search queries; only the Pexels service may add images.
    const contentHtml = sanitizeBlogHtml(result.data.contentHtml, { allowImages: false });
    if (contentHtml.replace(/<[^>]*>/g, "").trim().length < 40) {
      repairIssues = ["contentHtml temizlendikten sonra boş kaldı. Konuya uygun gerçek paragraflar üret."];
      continue;
    }

    const { contentImages, ...draft } = result.data;
    const images = await addPexelsImagesToDraft({
      contentHtml,
      coverImageQuery: draft.coverImageQuery,
      contentImages,
    });

    return {
      ...draft,
      categoryIds: [...new Set(draft.categoryIds)],
      seoKeywords: [...new Map(draft.seoKeywords.map((keyword) => [keyword.toLocaleLowerCase("tr-TR"), keyword])).values()],
      ...images,
    };
  }

  throw new BlogGenerationError("AI geçerli bir blog taslağı oluşturamadı. Lütfen isteğinizi yeniden deneyin.");
};
