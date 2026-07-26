import type { Request, Response } from "express";
import { slugify } from "../utils/slugify.js";
import prisma from "../lib/prisma.js";
import { Prisma } from "../generated/prisma/client.js";

export const createCategory = async (req: Request, res: Response) => {
  const { name, slug: requestedSlug, description } = req.body;

  if (!name || typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Hatalı name bilgisi",
    });
  }

  if (
    requestedSlug !== undefined &&
    (typeof requestedSlug !== "string" || requestedSlug.trim() === "")
  ) {
    return res.status(400).json({
      success: false,
      message: "Geçerli bir slug girilmelidir",
    });
  }

  const slug = slugify(
    typeof requestedSlug === "string" ? requestedSlug : name,
  );
  if (slug.length < 3 || slug.length > 50) {
    return res.status(400).json({
      success: false,
      message: "Slug en az 3 en fazla 50 karakter olmalıdır",
    });
  }

  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Description metin olmalıdır",
    });
  }

  const normalizedDescription =
    typeof description === "string" && description.trim() !== ""
      ? description.trim()
      : null;

  try {
    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        slug,
        description: normalizedDescription,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Kategori oluşturuldu",
      category,
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Bu slug zaten kullanılıyor",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: {
        name: "asc",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Kategoriler getirildi",
      categories,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Kategoriler getirilemedi",
    });
  }
};

export const getCategoryBySlug = async (req: Request, res: Response) => {
  const identifier = req.params.slug as string;

  try {
    const category = await prisma.category.findFirst({
      where: {
        OR: [{ id: identifier }, { slug: identifier }],
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Kategori bulunamadı",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Kategori getirildi",
      category,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Kategori getirilemedi",
    });
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, slug: requestedSlug, description } = req.body;

    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Kategori bulunamadı",
      });
    }

    if (
      name === undefined &&
      requestedSlug === undefined &&
      description === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "En az bir değişiklik yapmalısınız",
      });
    }

    if (
      name !== undefined &&
      (typeof name !== "string" || name.trim() === "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Geçerli bir kategori adı girilmelidir",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description metin olmalıdır",
      });
    }

    if (
      requestedSlug !== undefined &&
      (typeof requestedSlug !== "string" || requestedSlug.trim() === "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Geçerli bir slug girilmelidir",
      });
    }

    const newSlug =
      typeof requestedSlug === "string"
        ? slugify(requestedSlug)
        : typeof name === "string"
          ? slugify(name)
          : category.slug;

    if (newSlug.length < 3 || newSlug.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Slug en az 3 en fazla 50 karakter olmalıdır",
      });
    }

    const normalizedDescription =
      description === undefined
        ? category.description
        : typeof description === "string" && description.trim() !== ""
          ? description.trim()
          : null;

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        name: typeof name === "string" ? name.trim() : category.name,
        slug: newSlug,
        description: normalizedDescription,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Kategori güncellendi",
      category: updatedCategory,
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Bu slug zaten kullanılıyor",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Kategori güncellenemedi",
    });
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Kategori bulunamadı",
      });
    }

    const deletedCategory = await prisma.category.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: `${deletedCategory.name} kategorisi silindi`,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Kategori silinemedi",
    });
  }
};
