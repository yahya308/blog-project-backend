import type { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import argon2 from "argon2";
import { generateToken } from "../utils/jwt.js";

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "E-posta veya şifre hatalı",
    });
  }

  const isPasswordCorrect = await argon2.verify(user.passwordHash, password);

  if (!isPasswordCorrect) {
    return res.status(401).json({
      success: false,
      message: "E-posta veya şifre hatalı",
    });
  }
  const token = generateToken(user.id, user.role);

  res.cookie("auth-token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Giriş başarılı",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};

export const me = (req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    name: req.user?.name,
  });
};

export const logout = (_req: Request, res: Response) => {
  res.clearCookie("auth-token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Çıkış başarılı",
  });
};
