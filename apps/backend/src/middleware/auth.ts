import type { NextFunction, Request, Response } from "express";
import { ACCESS_COOKIE, ADMIN_ACCESS_COOKIE } from "../lib/cookies.js";
import { forbidden, unauthorized } from "../lib/errors.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { prisma } from "../lib/prisma.js";

function extractToken(req: Request, cookieName = ACCESS_COOKIE): string | undefined {
  const cookie = req.cookies?.[cookieName] as string | undefined;
  if (cookie) return cookie;
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return undefined;
}

/**
 * Дэлгүүрийн session: зөвхөн худалдан авагч. Админы token дэлгүүрт хүчингүй
 * (админ дэлгүүр дээр "нэвтэрсэн" харагдахгүй, админ хэсэг тусдаа cookie-тэй).
 */
/** Нэвтэрсэн бол req.user-ийг тохируулна, үгүй бол алгасна */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (token) {
    const payload = verifyAccessToken(token);
    if (payload && payload.role !== "ADMIN") req.user = { id: payload.sub, role: payload.role };
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) throw unauthorized();
  const payload = verifyAccessToken(token);
  // TOKEN_EXPIRED кодыг frontend хүлээж аваад /auth/refresh дуудна
  if (!payload) throw unauthorized("Нэвтрэлтийн хугацаа дууссан", "TOKEN_EXPIRED");
  if (payload.role === "ADMIN") throw unauthorized();
  req.user = { id: payload.sub, role: payload.role };
  next();
}

/**
 * ADMIN эрх шалгана. JWT-д итгэхээс гадна DB-ээс эрх, идэвхтэй эсэхийг
 * дахин шалгадаг тул эрх хассан даруйд хүчингүй болно.
 */
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req, ADMIN_ACCESS_COOKIE);
  if (!token) throw unauthorized();
  const payload = verifyAccessToken(token);
  if (!payload) throw unauthorized("Нэвтрэлтийн хугацаа дууссан", "TOKEN_EXPIRED");
  req.user = { id: payload.sub, role: payload.role };
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { role: true, isActive: true },
  });
  if (!user || !user.isActive) throw unauthorized();
  if (user.role !== "ADMIN") throw forbidden();
  next();
}
