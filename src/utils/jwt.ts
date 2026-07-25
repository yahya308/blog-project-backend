/* 

func token üret. token üretmek için gerekli verileri alırız import ile{

bazı hesap bilgileri (tahminen kullanıcı uuid si) ile token oluşturulur. 

res.cookie ile cookie ye yazılır. 

pinia nın anlayabileceği şekilde response döner. 
}*/
import jwt from "jsonwebtoken";
import "dotenv/config";
import type { Role } from "../generated/prisma/enums.js";

type TokenPayload = {
  userId: string;
  role: Role;
};

export function generateToken(userId: string, role: Role) {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET .env içinde tanımlanmalı");
  }

  const payload = {
    userId,
    role,
  };

  const jwtToken = jwt.sign(payload, jwtSecret, {
    expiresIn: "1d",
  });

  return jwtToken;
}

export function verifyToken(token: string): TokenPayload {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET .env içinde tanımlanmadı");
  }

  const jwtUser = jwt.verify(token, jwtSecret);

  if (typeof jwtUser === "string") {
    throw new Error("jwt verify string döndü.");
  }
  if (typeof jwtUser.userId !== "string") {
    throw new Error("Geçerli userId alanı bulunmuyor");
  }
  if (jwtUser.role !== "ADMIN") {
    throw new Error("Geçersiz role alanı");
  }

  return {
    userId: jwtUser.userId,
    role: jwtUser.role,
  };
}

/*func token verify. verify için gerekli verileri alıp kontrol ederiz.

cookie-parser burada kullanılır. 

*/
