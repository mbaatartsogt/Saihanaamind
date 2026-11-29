import { parseLogin, type ContactChannel, type PublicUser, type SendOtpResponse } from "@volt/shared";
import { env } from "../../config/env.js";
import type { User } from "../../generated/prisma/client.js";
import { fakeVerify, generateToken, hashPassword, sha256, verifyPassword } from "../../lib/crypto.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError, conflict, unauthorized } from "../../lib/errors.js";
import { signAccessToken } from "../../lib/jwt.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import { consumeCode, issueCode, maskTarget } from "./otp.service.js";

export interface ClientMeta {
  ip?: string;
  userAgent?: string;
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
}

/** Хоёр таб зэрэг refresh хийхэд нэгийг нь logout болгохгүйн тулд */
const REFRESH_REUSE_GRACE_MS = 30_000;

export function toPublicUser(
  user: Pick<User, "id" | "email" | "name" | "phone" | "role" | "createdAt" | "emailVerifiedAt" | "phoneVerifiedAt">,
): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    emailVerified: !!user.emailVerifiedAt,
    phoneVerified: !!user.phoneVerifiedAt,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

type Contact = { channel: ContactChannel; target: string };

/** Энэ утас/имэйлээр бүртгэл бий эсэх. Баталгаажаагүй хуучин утас "эзэнгүй" гэж үзнэ. */
async function findOwner(c: Contact) {
  return c.channel === "email"
    ? prisma.user.findUnique({ where: { email: c.target } })
    : prisma.user.findFirst({ where: { phone: c.target, phoneVerifiedAt: { not: null } } });
}

const takenMessage = (c: Contact) =>
  c.channel === "phone" ? "Энэ утасны дугаараар бүртгэл үүссэн байна. Нэвтэрнэ үү." : "Энэ имэйл хаягаар бүртгэл үүссэн байна. Нэвтэрнэ үү.";

/**
 * Баталгаажуулсан утсыг өөр бүртгэлийн баталгаажаагүй (хуучин) утаснаас чөлөөлнө —
 * кодоор эзэмшлээ нотолсон хүн давуу эрхтэй.
 */
export async function releaseUnverifiedPhone(tx: Prisma.TransactionClient, phone: string, exceptUserId?: string) {
  await tx.user.updateMany({
    where: { phone, phoneVerifiedAt: null, ...(exceptUserId ? { id: { not: exceptUserId } } : {}) },
    data: { phone: null },
  });
}

/** Бүртгэл / нууц үг сэргээх код илгээх */
export async function sendOtp(
  input: Contact & { purpose: "register" | "reset" },
  ip?: string,
): Promise<SendOtpResponse> {
  const owner = await findOwner(input);
  if (input.purpose === "register") {
    if (owner) throw conflict(takenMessage(input), input.channel === "phone" ? "PHONE_TAKEN" : "EMAIL_TAKEN");
    return issueCode({ purpose: "REGISTER", channel: input.channel, target: input.target, ip });
  }
  // Нууц үг сэргээх: бүртгэл байгаа эсэхийг ил гаргахгүй — байхгүй бол код илгээхгүй ч ижил хариу
  if (!owner || !owner.isActive) {
    return issueFakeResponse(input);
  }
  return issueCode({ purpose: "RESET_PASSWORD", channel: input.channel, target: input.target, userId: owner.id, ip });
}

/** Бүртгэлгүй хаягт ч жинхэнэ хариутай ижил бүтэцтэй хариу (enumeration-аас хамгаална) */
function issueFakeResponse(c: Contact): SendOtpResponse {
  return {
    channel: c.channel,
    sentTo: maskTarget(c.channel, c.target),
    expiresInSeconds: env.OTP_TTL_MINUTES * 60,
    resendInSeconds: env.OTP_RESEND_SECONDS,
  };
}

export async function issueTokens(user: Pick<User, "id" | "role">, meta: ClientMeta): Promise<IssuedTokens> {
  const refreshToken = generateToken();
  await prisma.refreshToken.create({
    data: {
      tokenHash: sha256(refreshToken),
      userId: user.id,
      ip: meta.ip?.slice(0, 64),
      userAgent: meta.userAgent?.slice(0, 255),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return { accessToken: signAccessToken({ sub: user.id, role: user.role }), refreshToken };
}

/** Бүртгэл: утас эсвэл имэйл рүү ирсэн кодоор баталгаажуулж үүсгэнэ */
export async function register(
  input: Contact & { name: string; password: string; code: string },
  meta: ClientMeta,
) {
  if (await findOwner(input)) throw conflict(takenMessage(input), input.channel === "phone" ? "PHONE_TAKEN" : "EMAIL_TAKEN");
  await consumeCode({ purpose: "REGISTER", target: input.target, code: input.code });

  const passwordHash = await hashPassword(input.password);
  const now = new Date();
  const user = await prisma.$transaction(async (tx) => {
    if (input.channel === "phone") await releaseUnverifiedPhone(tx, input.target);
    return tx.user.create({
      data: {
        name: input.name,
        passwordHash,
        ...(input.channel === "phone"
          ? { phone: input.target, phoneVerifiedAt: now }
          : { email: input.target, emailVerifiedAt: now }),
      },
    });
  });
  const tokens = await issueTokens(user, meta);
  return { user: toPublicUser(user), tokens };
}

/**
 * Нэвтрэх. scope:
 *  - "customer" — дэлгүүрийн /login: ЗӨВХӨН худалдан авагч (админ бүртгэл энд нэвтэрч чадахгүй)
 *  - "admin"    — /admin/login: ЗӨВХӨН админ
 * Буруу хэсгээс нэвтрэхэд "имэйл эсвэл нууц үг буруу" гэж хариулна — бүртгэл аль төрлийнх болохыг ил гаргахгүй.
 */
export async function login(input: { login: string; password: string }, meta: ClientMeta, scope: "customer" | "admin" = "customer") {
  const id = parseLogin(input.login);
  const invalid = () =>
    unauthorized(
      scope === "admin" ? "Имэйл эсвэл нууц үг буруу байна" : "Нэвтрэх нэр эсвэл нууц үг буруу байна",
      "INVALID_CREDENTIALS",
    );
  // Утсаар зөвхөн баталгаажсан утастай бүртгэл нэвтэрнэ
  const user = !id
    ? null
    : id.kind === "email"
      ? await prisma.user.findUnique({ where: { email: id.value } })
      : await prisma.user.findFirst({ where: { phone: id.value, phoneVerifiedAt: { not: null } } });
  if (!user) {
    await fakeVerify(input.password);
    throw invalid();
  }
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw invalid();
  if ((scope === "admin") !== (user.role === "ADMIN")) throw invalid();
  if (!user.isActive) throw unauthorized("Таны бүртгэл түр хаагдсан байна. Бидэнтэй холбогдоно уу.", "ACCOUNT_DISABLED");

  const tokens = await issueTokens(user, meta);
  return { user: toPublicUser(user), tokens };
}

/**
 * Refresh token rotation:
 *  - хүчинтэй token → хуучныг хүчингүй болгож шинэ хос олгоно
 *  - саяхан (30 сек) rotate хийгдсэн token → зэрэгцээ хүсэлт гэж үзээд шинэ cookie олгохгүй (null)
 *  - түүнээс хойш дахин ашиглагдсан token → хулгайлагдсан гэж үзээд бүх session-ийг цуцална
 */
export async function refresh(
  rawToken: string | undefined,
  meta: ClientMeta,
  scope: "customer" | "admin" = "customer",
): Promise<{ user: PublicUser; tokens: IssuedTokens | null }> {
  if (!rawToken) throw unauthorized("Нэвтрэх шаардлагатай", "NO_REFRESH_TOKEN");

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(rawToken) },
    include: { user: true },
  });
  if (!stored) throw unauthorized("Нэвтрэх шаардлагатай", "INVALID_REFRESH_TOKEN");

  const { user } = stored;
  // Дэлгүүрийн refresh-ээр админ, админы refresh-ээр худалдан авагч сэргэхгүй (session тусдаа)
  if ((scope === "admin") !== (user.role === "ADMIN")) throw unauthorized("Нэвтрэх шаардлагатай", "INVALID_REFRESH_TOKEN");

  if (stored.revokedAt) {
    // Зөвхөн rotation-оор (logout, нууц үг солих, reuse биш) солигдсон token-д grace үйлчилнэ
    if (stored.rotatedAt && Date.now() - stored.rotatedAt.getTime() <= REFRESH_REUSE_GRACE_MS && user.isActive) {
      return { user: toPublicUser(user), tokens: null };
    }
    await prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    logger.warn({ userId: user.id, ip: meta.ip }, "Refresh token reuse илэрлээ — бүх session цуцлагдлаа");
    throw unauthorized("Аюулгүй байдлын үүднээс дахин нэвтэрнэ үү", "REFRESH_TOKEN_REUSED");
  }

  if (stored.expiresAt < new Date()) throw unauthorized("Нэвтрэлтийн хугацаа дууссан", "REFRESH_TOKEN_EXPIRED");
  if (!user.isActive) throw unauthorized("Таны бүртгэл түр хаагдсан байна", "ACCOUNT_DISABLED");

  // Нөхцөлтэй update — зэрэгцээ 2 хүсэлтээс зөвхөн нэг нь амжилттай болно
  const revoked = await prisma.refreshToken.updateMany({
    where: { id: stored.id, revokedAt: null },
    data: { revokedAt: new Date(), rotatedAt: new Date() },
  });
  if (revoked.count === 0) return { user: toPublicUser(user), tokens: null };

  const tokens = await issueTokens(user, meta);
  return { user: toPublicUser(user), tokens };
}

export async function logout(rawToken: string | undefined) {
  if (!rawToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: sha256(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function logoutAll(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) throw unauthorized();
  return toPublicUser(user);
}

/** Нууц үг сэргээх: утас/имэйл рүү ирсэн код + шинэ нууц үг */
export async function resetPassword(input: Contact & { code: string; password: string }) {
  const owner = await findOwner(input);
  // Бүртгэлгүй бол кодын алдаатай ижил хариу (enumeration-аас хамгаална)
  if (!owner || !owner.isActive) {
    const msg = "Кодын хугацаа дууссан эсвэл хүчингүй байна. Шинэ код авна уу.";
    throw new AppError(400, msg, "OTP_EXPIRED", { code: [msg] });
  }
  await consumeCode({ purpose: "RESET_PASSWORD", target: input.target, code: input.code, userId: owner.id });

  const passwordHash = await hashPassword(input.password);
  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: owner.id },
      // Кодыг хүлээн авсан нь тухайн хаягийг эзэмшдэгийг баталж байна
      data: { passwordHash, ...(input.channel === "email" ? { emailVerifiedAt: owner.emailVerifiedAt ?? now } : {}) },
    }),
    // Бусад бүх төхөөрөмжөөс гаргана
    prisma.refreshToken.updateMany({ where: { userId: owner.id, revokedAt: null }, data: { revokedAt: now } }),
  ]);
}
