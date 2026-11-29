import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const message = (text: string) => ({ error: { code: "RATE_LIMITED", message: text } });

/** Бүх API-д: 15 минутад 600 хүсэлт / IP */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 10_000 : 600,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Хэт олон хүсэлт илгээлээ. Түр хүлээгээд дахин оролдоно уу."),
});

/** Нэвтрэх/бүртгүүлэх: 15 минутад 20 оролдлого / IP */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 10_000 : 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message("Хэт олон оролдлого хийлээ. 15 минутын дараа дахин оролдоно уу."),
});

/** Админ нэвтрэх: 15 минутад 10 амжилтгүй оролдлого / IP */
export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 10_000 : 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message("Хэт олон оролдлого хийлээ. 15 минутын дараа дахин оролдоно уу."),
});

/** Нууц үг сэргээх имэйл: 1 цагт 5 / IP */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 10_000 : 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Хэт олон хүсэлт илгээлээ. 1 цагийн дараа дахин оролдоно уу."),
});

/** Баталгаажуулах код илгээх (SMS/имэйл): 15 минутад 8 / IP. Нэг утас/имэйл рүү илгээх хязгаарыг сервис давхар шалгана. */
export const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Хөгжүүлэлтэд олон удаа туршина; production-д 8
  limit: env.NODE_ENV === "production" ? 8 : 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: message("Хэт олон код хүслээ. 15 минутын дараа дахин оролдоно уу."),
});
