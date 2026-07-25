import type { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { slugify } from "../utils/slugify.js";
import { Prisma } from "../generated/prisma/client.js";

export const createBlog = async (req: Request, res: Response) => {
  const { title, excerpt, content, coverImage, status, categoryIds } = req.body;

  const authorId = req.user?.id;

  if (title === undefined || typeof title !== "string" || title.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Geçersiz başlık.",
    });
  }

  if (
    content === undefined ||
    typeof content !== "string" ||
    content.trim() === ""
  ) {
    return res.status(400).json({
      success: false,
      message: "Geçersiz içerik.",
    });
  }

  if (!authorId) {
    return res.status(401).json({
      success: false,
      message: "Yetkisiz erişim.",
    });
  }

  if (excerpt !== undefined && typeof excerpt !== "string") {
    return res.status(400).json({
      success: false,
      message: "Excerpt metin olmalıdır.",
    });
  }

  if (coverImage !== undefined && typeof coverImage !== "string") {
    return res.status(400).json({
      success: false,
      message: "Cover image metin olmalıdır.",
    });
  }

  if (status !== undefined && status !== "TASLAK" && status !== "YAYINDA") {
    return res.status(400).json({
      success: false,
      message: "Geçersiz blog durumu.",
    });
  }

  const normalizedStatus = status === "YAYINDA" ? "YAYINDA" : "TASLAK";

  if (
    categoryIds !== undefined &&
    (!Array.isArray(categoryIds) ||
      !categoryIds.every((id) => typeof id === "string"))
  ) {
    return res.status(400).json({
      success: false,
      message: "categoryIds string dizisi olmalıdır.",
    });
  }

  const normalizedCategoryIds = Array.isArray(categoryIds) ? categoryIds : [];
  const uniqueCategoryIds = [...new Set(normalizedCategoryIds)];

  const slug = slugify(title);
  const publishedAt = normalizedStatus === "YAYINDA" ? new Date() : null;

  try {
    const existingCategories = await prisma.category.findMany({
      where: {
        id: {
          in: uniqueCategoryIds,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingCategories.length !== uniqueCategoryIds.length) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kategori ID'si gönderildi.",
      });
    }

    const categoryConnections = uniqueCategoryIds.map((id) => ({
      id,
    }));

    const blog = await prisma.blog.create({
      data: {
        slug,
        title: title.trim(),
        content: content.trim(),
        excerpt:
          typeof excerpt === "string" && excerpt.trim() !== ""
            ? excerpt.trim()
            : null,
        coverImage:
          typeof coverImage === "string" && coverImage.trim() !== ""
            ? coverImage.trim()
            : null,
        status: normalizedStatus,
        publishedAt,
        authorId,
        categories: {
          connect: categoryConnections,
        },
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
        categories: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Blog oluşturuldu",
      blog,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Bu başlığa ait bir blog zaten mevcut",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Blog oluşturma hatası.",
    });
  }
};

export const getPublishedBlogs = async (req: Request, res: Response) => {
  try {
    const publishedBlogs = await prisma.blog.findMany({
      where: {
        status: "YAYINDA",
        publishedAt: {
          lte: new Date(),
        },
      },
      orderBy: {
        publishedAt: "desc",
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
        categories: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Yayınlanmış bloglar getirildi",
      blogs: publishedBlogs,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Bloglar getirilemedi",
    });
  }
};

export const getAdminBlogs = async (req: Request, res: Response) => {
  try {
    const allBlogs = await prisma.blog.findMany({
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
        categories: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Tüm bloglar getirildi",
      blogs: allBlogs,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Bloglar getirilemedi",
    });
  }
};

export const getPublishedBlogBySlug = async (req: Request, res: Response) => {
  const slug = req.params.slug as string;

  try {
    const blog = await prisma.blog.findFirst({
      where: {
        slug,
        status: "YAYINDA",
        publishedAt: {
          lte: new Date(),
        },
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
        categories: true,
      },
    });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog bulunamadı",
      });
    }
    return res.status(200).json({
      success: true,
      blog,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Bir hata oldu",
    });
  }
};

export const getAdminBlogById = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  try {
    const blog = await prisma.blog.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        categories: true,
      },
    });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog bulunamadı",
      });
    }

    return res.status(200).json({
      success: true,
      blog,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Blog getirilemedi",
    });
  }
};

export const updateBlog = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const { title, excerpt, content, coverImage, status, categoryIds } = req.body;

  try {
    const blog = await prisma.blog.findUnique({
      where: { id },
    });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog bulunamadı",
      });
    }

    if (
      title === undefined &&
      excerpt === undefined &&
      content === undefined &&
      coverImage === undefined &&
      status === undefined &&
      categoryIds === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "En az bir alan güncellenmelidir",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || title.trim() === "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz başlık.",
      });
    }

    if (
      content !== undefined &&
      (typeof content !== "string" || content.trim() === "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz içerik.",
      });
    }

    if (excerpt !== undefined && typeof excerpt !== "string") {
      return res.status(400).json({
        success: false,
        message: "Excerpt metin olmalıdır.",
      });
    }

    if (coverImage !== undefined && typeof coverImage !== "string") {
      return res.status(400).json({
        success: false,
        message: "Cover image metin olmalıdır.",
      });
    }

    if (status !== undefined && status !== "TASLAK" && status !== "YAYINDA") {
      return res.status(400).json({
        success: false,
        message: "Geçersiz blog durumu.",
      });
    }

    if (
      categoryIds !== undefined &&
      (!Array.isArray(categoryIds) ||
        !categoryIds.every(
          (categoryId: unknown) => typeof categoryId === "string",
        ))
    ) {
      return res.status(400).json({
        success: false,
        message: "categoryIds string dizisi olmalıdır.",
      });
    }

    const updatedTitle = typeof title === "string" ? title.trim() : blog.title;

    const updatedSlug =
      typeof title === "string" ? slugify(updatedTitle) : blog.slug;

    const updatedStatus =
      status === "TASLAK" || status === "YAYINDA" ? status : blog.status;

    let updatedPublishedAt = blog.publishedAt;

    if (blog.status === "TASLAK" && updatedStatus === "YAYINDA") {
      updatedPublishedAt = new Date();
    }

    if (updatedStatus === "TASLAK") {
      updatedPublishedAt = null;
    }

    const updatedContent =
      typeof content === "string" ? content.trim() : blog.content;

    const updatedExcerpt =
      excerpt === undefined
        ? blog.excerpt
        : excerpt.trim() === ""
          ? null
          : excerpt.trim();

    const updatedCoverImage =
      coverImage === undefined
        ? blog.coverImage
        : coverImage.trim() === ""
          ? null
          : coverImage.trim();

    let categoryUpdate:
      | {
          set: { id: string }[];
        }
      | undefined;

    if (categoryIds !== undefined) {
      const normalizedCategoryIds = categoryIds as string[];
      const uniqueCategoryIds = [...new Set(normalizedCategoryIds)];

      const existingCategories = await prisma.category.findMany({
        where: {
          id: {
            in: uniqueCategoryIds,
          },
        },
        select: {
          id: true,
        },
      });

      if (existingCategories.length !== uniqueCategoryIds.length) {
        return res.status(400).json({
          success: false,
          message: "Geçersiz kategori ID'si gönderildi.",
        });
      }

      categoryUpdate = {
        set: uniqueCategoryIds.map((categoryId) => ({
          id: categoryId,
        })),
      };
    }

    const updatedBlog = await prisma.blog.update({
      where: { id },
      data: {
        title: updatedTitle,
        slug: updatedSlug,
        content: updatedContent,
        excerpt: updatedExcerpt,
        coverImage: updatedCoverImage,
        status: updatedStatus,
        publishedAt: updatedPublishedAt,
        ...(categoryUpdate !== undefined && {
          categories: categoryUpdate,
        }),
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        categories: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Blog güncellendi",
      blog: updatedBlog,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Bu başlığa ait başka bir blog zaten mevcut",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Blog güncellenemedi",
    });
  }
};

export const deleteBlog = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const blog = await prisma.blog.findUnique({ where: { id } });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog bulunamadı",
      });
    }

    await prisma.blog.delete({ where: { id } });
    return res.status(200).json({
      success: true,
      message: "Blog silindi",
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Blog silinemedi",
    });
  }
};
