import type { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import argon2 from "argon2";

export const getUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(200).json({
      success: true,
      message: "Kullanıcılar getirildi",
      users,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Kullanıcılar getirilemedi",
      users: null,
    });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const createdUser = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(201).json({
      success: true,
      message: "Kullanıcı oluşturuldu",
      user: createdUser,
    });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Bu e-posta zaten kullanılıyor",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Kullanıcı oluşturulamadı",
    });
  }
};
