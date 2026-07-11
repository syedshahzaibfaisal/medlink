import jwt from "jsonwebtoken";
import crypto from "crypto";
import { Role } from "@prisma/client";
import { env } from "@/config/env";
import { prisma } from "@/config/prisma";

export function signAccessToken(userId: string, role: Role) {
  return jwt.sign({ userId, role }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpires,
  });
}

export async function issueRefreshToken(userId: string) {
  const token = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // matches JWT_REFRESH_EXPIRES=30d default

  await prisma.refreshToken.create({
    data: { token, userId, expiresAt },
  });
  return token;
}

export async function rotateRefreshToken(oldToken: string) {
  const existing = await prisma.refreshToken.findUnique({ where: { token: oldToken } });
  if (!existing || existing.revoked || existing.expiresAt < new Date()) {
    return null;
  }
  await prisma.refreshToken.update({
    where: { token: oldToken },
    data: { revoked: true },
  });
  return existing.userId;
}
