import type { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { generateBlogDraftWithAi } from "../services/blog-generation.service.js";

export const generateBlogDraft = async (req: Request, res: Response) => {
  const { prompt } = req.body;

  if (typeof prompt !== "string" || prompt.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Geçerli bir prompt gönderilmelidir.",
    });
  }

  try {
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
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
      message: "Blog üretim servisi çalıştı.",
      draft,
    });
  } catch (error) {
    console.error("Blog taslağı oluşturulamadı:", error);

    return res.status(500).json({
      success: false,
      message: "Blog taslağı oluşturulurken bir hata oluştu.",
    });
  }
};
