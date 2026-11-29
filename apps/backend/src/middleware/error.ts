import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: `Хаяг олдсонгүй: ${req.method} ${req.path}` } });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
  }

  if (err instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      (details[key] ??= []).push(issue.message);
    }
    const first = err.issues[0]?.message ?? "Оруулсан мэдээлэл буруу байна";
    return res.status(422).json({ error: { code: "VALIDATION_ERROR", message: first, details } });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: { code: "DUPLICATE", message: "Ийм мэдээлэл аль хэдийн бүртгэлтэй байна" } });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Олдсонгүй" } });
    }
    if (err.code === "P2003") {
      return res.status(409).json({ error: { code: "FK_CONSTRAINT", message: "Холбоотой өгөгдөл байгаа тул үйлдлийг гүйцэтгэх боломжгүй" } });
    }
  }

  // express.json() буруу JSON
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: { code: "INVALID_JSON", message: "JSON формат буруу байна" } });
  }

  const status = (err as { status?: number; statusCode?: number })?.status ?? (err as { statusCode?: number })?.statusCode;
  if (status === 404) {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Файл олдсонгүй" } });
  }
  if (status === 413) {
    return res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Хүсэлтийн хэмжээ хэт том байна" } });
  }
  // express.static, body-parser зэргийн бусад 4xx (жишээ нь "../" агуулсан зам → 403)
  if (status && status >= 400 && status < 500) {
    return res.status(status).json({ error: { code: `HTTP_${status}`, message: "Хүсэлт буруу байна" } });
  }

  logger.error({ err, method: req.method, url: req.originalUrl }, "Unhandled error");
  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Серверт алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.",
      ...(env.isProd ? {} : { debug: err instanceof Error ? err.message : String(err) }),
    },
  });
}
