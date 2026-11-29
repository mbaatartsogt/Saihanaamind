import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { formatPhone, OTP_LENGTH, type ContactChannel, type SendOtpResponse } from "@volt/shared";
import { env } from "../../config/env.js";
import type { OtpChannel, OtpPurpose } from "../../generated/prisma/client.js";
import { AppError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { mailEnabled, otpEmail, sendMail } from "../../lib/mailer.js";
import { prisma } from "../../lib/prisma.js";
import { sendSms, smsEnabled } from "../../lib/sms.js";

/**
 * Нэг удаагийн код (OTP).
 *  - 6 оронтой, HMAC-аар хадгална (ил кодыг DB-д хадгалахгүй)
 *  - OTP_TTL_MINUTES хүчинтэй, OTP_MAX_ATTEMPTS удаа буруу оруулбал хүчингүй
 *  - Нэг хаяг руу OTP_RESEND_SECONDS-д нэг удаа, цагт OTP_MAX_PER_HOUR удаа
 *  - Шинэ код илгээхэд өмнөх идэвхтэй код хүчингүй болно
 */

const otpError = (message: string, code: string, status = 400) => new AppError(status, message, code, { code: [message] });

function hashCode(purpose: OtpPurpose, target: string, code: string) {
  return createHmac("sha256", env.JWT_ACCESS_SECRET).update(`otp:${purpose}:${target}:${code}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** 9911-**33, b***@gmail.com */
export function maskTarget(channel: ContactChannel, target: string) {
  if (channel === "phone") {
    const p = formatPhone(target);
    return p.length === 9 ? `${p.slice(0, 5)}**${p.slice(7)}` : p;
  }
  const [user = "", domain = ""] = target.split("@");
  return `${user.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(user.length - 1, 5)))}@${domain}`;
}

const dbChannel = (channel: ContactChannel): OtpChannel => (channel === "phone" ? "SMS" : "EMAIL");

/** Хөгжүүлэлтийн орчинд SMS/SMTP тохируулаагүй үед кодыг хариунд буцаана (туршихад) */
function exposeDevCode(channel: ContactChannel) {
  if (env.isProd && !env.DEMO_MODE) return false;
  return channel === "phone" ? !smsEnabled() : !mailEnabled();
}

export async function issueCode(opts: {
  purpose: OtpPurpose;
  channel: ContactChannel;
  target: string;
  userId?: string;
  ip?: string;
}): Promise<SendOtpResponse> {
  const { purpose, channel, target } = opts;
  const now = Date.now();

  const last = await prisma.verificationCode.findFirst({
    where: { target, purpose },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (last) {
    const wait = Math.ceil((last.createdAt.getTime() + env.OTP_RESEND_SECONDS * 1000 - now) / 1000);
    if (wait > 0) {
      throw new AppError(429, `Дахин код авахын тулд ${wait} секунд хүлээнэ үү`, "OTP_COOLDOWN", { retryAfter: [String(wait)] });
    }
  }

  const sentLastHour = await prisma.verificationCode.count({
    where: { target, createdAt: { gte: new Date(now - 60 * 60 * 1000) } },
  });
  if (sentLastHour >= env.OTP_MAX_PER_HOUR) {
    throw new AppError(429, "Энэ хаяг руу хэт олон код илгээлээ. 1 цагийн дараа дахин оролдоно уу.", "OTP_LIMIT");
  }

  const code = String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
  const created = await prisma.$transaction(async (tx) => {
    await tx.verificationCode.updateMany({
      where: { target, purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    return tx.verificationCode.create({
      data: {
        purpose,
        channel: dbChannel(channel),
        target,
        userId: opts.userId,
        codeHash: hashCode(purpose, target, code),
        expiresAt: new Date(now + env.OTP_TTL_MINUTES * 60 * 1000),
        ip: opts.ip?.slice(0, 64),
      },
    });
  });

  try {
    if (channel === "phone") {
      // Латин үсгээр — 1 SMS-д багтана (кирилл бол 70 тэмдэгт)
      await sendSms(
        target,
        `SaihanaaMind: batalgaajuulah kod ${code}. ${env.OTP_TTL_MINUTES} minutiin dotor huchintei. Hend ch buu hel.`,
      );
    } else {
      const mailPurpose = purpose === "REGISTER" ? "register" : purpose === "RESET_PASSWORD" ? "reset" : "verify";
      await sendMail({ to: target, ...otpEmail(code, mailPurpose, env.OTP_TTL_MINUTES) });
    }
  } catch (err) {
    // Илгээж чадаагүй кодыг устгана — хүлээх хугацаа тоологдохгүй
    await prisma.verificationCode.delete({ where: { id: created.id } }).catch(() => undefined);
    logger.error({ err, channel, purpose }, "Баталгаажуулах код илгээж чадсангүй");
    throw new AppError(
      502,
      channel === "phone" ? "SMS илгээж чадсангүй. Түр хүлээгээд дахин оролдоно уу." : "Имэйл илгээж чадсангүй. Түр хүлээгээд дахин оролдоно уу.",
      "OTP_SEND_FAILED",
    );
  }

  return {
    channel,
    sentTo: maskTarget(channel, target),
    expiresInSeconds: env.OTP_TTL_MINUTES * 60,
    resendInSeconds: env.OTP_RESEND_SECONDS,
    ...(exposeDevCode(channel) ? { devCode: code } : {}),
  };
}

/**
 * Кодыг шалгаж, амжилттай бол хэрэглэсэн болгоно (нэг удаа).
 * Буруу бол оролдлогын тоог нэмж, үлдсэн оролдлогыг хэлнэ.
 */
export async function consumeCode(opts: { purpose: OtpPurpose; target: string; code: string; userId?: string }): Promise<void> {
  const { purpose, target, code } = opts;
  const row = await prisma.verificationCode.findFirst({
    where: { target, purpose, consumedAt: null, ...(opts.userId ? { userId: opts.userId } : {}) },
    orderBy: { createdAt: "desc" },
  });

  if (!row || row.expiresAt < new Date() || row.attempts >= env.OTP_MAX_ATTEMPTS) {
    throw otpError("Кодын хугацаа дууссан эсвэл хүчингүй байна. Шинэ код авна уу.", "OTP_EXPIRED");
  }

  if (!safeEqual(row.codeHash, hashCode(purpose, target, code))) {
    const updated = await prisma.verificationCode.update({
      where: { id: row.id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    const left = env.OTP_MAX_ATTEMPTS - updated.attempts;
    if (left <= 0) throw otpError("Буруу код олон удаа оруулсан. Шинэ код авна уу.", "OTP_EXPIRED");
    throw otpError(`Код буруу байна. ${left} оролдлого үлдлээ.`, "OTP_INVALID");
  }

  // Зэрэгцээ хоёр хүсэлтээс зөвхөн нэг нь амжилттай
  const used = await prisma.verificationCode.updateMany({
    where: { id: row.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (used.count === 0) throw otpError("Код аль хэдийн ашиглагдсан байна. Шинэ код авна уу.", "OTP_EXPIRED");
}

/** Аль сувгаар код илгээх боломжтой */
export function availableChannels() {
  return {
    // Хөгжүүлэлтэд console-д хэвлэнэ; production-д жинхэнэ үйлчилгээ шаардлагатай
    phone: smsEnabled() || !env.isProd || env.DEMO_MODE,
    email: mailEnabled() || !env.isProd || env.DEMO_MODE,
  };
}
