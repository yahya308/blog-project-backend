import type { Request, Response, NextFunction } from "express";

import prisma from "../lib/prisma.js";
import { verifyToken } from "../utils/jwt.js";

const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.cookies["auth-token"];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Yetkisiz erişim",
    });
  }

  try {
    const payload = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Yetkisiz erişim",
      });
    }

    req.user = user;

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Geçersiz veya süresi dolmuş token",
    });
  }
};

export default authenticate;
