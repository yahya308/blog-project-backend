import type { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { BlogGenerationError, generateBlogDraftWithAi } from "../services/blog-generation.service.js";

export const generateBlogDraft = async (req: Request, res: Response) => {
  const { prompt } = req.body ?? {};

  if (typeof prompt !== "string" || prompt.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Geçerli bir prompt gönderilmelidir.",
    });
  }

  if (prompt.trim().length > 6000) {
    return res.status(400).json({
      success: false,
      message: "Blog isteği en fazla 6000 karakter olabilir.",
    });
  }

  try {
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    const draft = await generateBlogDraftWithAi({
      prompt: prompt.trim(),
      categories,
    });

    return res.status(200).json({
      success: true,
      message: "Blog taslağı oluşturuldu.",
      draft,
    });
  } catch (error) {
    if (error instanceof BlogGenerationError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Blog taslağı oluşturulamadı:", error instanceof Error ? error.name : "UnknownError");

    return res.status(500).json({
      success: false,
      message: "Blog taslağı oluşturulurken bir hata oluştu.",
    });
  }
};
