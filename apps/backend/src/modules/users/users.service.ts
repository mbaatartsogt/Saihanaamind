import type { ContactChannel, PublicUser, SendOtpResponse } from "@volt/shared";
import { hashPassword, sha256, verifyPassword } from "../../lib/crypto.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { releaseUnverifiedPhone, toPublicUser } from "../auth/auth.service.js";
import { consumeCode, issueCode } from "../auth/otp.service.js";

export async function updateProfile(userId: string, input: { name: string }): Promise<PublicUser> {
  const user = await prisma.user.update({ where: { id: userId }, data: { name: input.name } });
  return toPublicUser(user);
}

type Contact = { channel: ContactChannel; target: string };

/** Өөр бүртгэлд баталгаажсан (эсвэл имэйлээр бүртгэлтэй) бол ашиглах боломжгүй */
async function assertContactFree(userId: string, c: Contact) {
  const other =
    c.channel === "email"
      ? await prisma.user.findFirst({ where: { email: c.target, id: { not: userId } }, select: { id: true } })
      : await prisma.user.findFirst({
          where: { phone: c.target, phoneVerifiedAt: { not: null }, id: { not: userId } },
          select: { id: true },
        });
  if (other) {
    throw conflict(
      c.channel === "phone" ? "Энэ утасны дугаар өөр бүртгэлд ашиглагдаж байна" : "Энэ имэйл хаяг өөр бүртгэлд ашиглагдаж байна",
      c.channel === "phone" ? "PHONE_TAKEN" : "EMAIL_TAKEN",
    );
  }
}

/** Профайл: шинэ (эсвэл одоогийн баталгаажаагүй) утас / имэйл рүү код илгээх */
export async function sendContactCode(userId: string, c: Contact, ip?: string): Promise<SendOtpResponse> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound("Хэрэглэгч олдсонгүй");
  const current = c.channel === "phone" ? user.phone : user.email;
  const verified = c.channel === "phone" ? user.phoneVerifiedAt : user.emailVerifiedAt;
  if (current === c.target && verified) {
    throw badRequest(c.channel === "phone" ? "Энэ дугаар аль хэдийн баталгаажсан" : "Энэ имэйл аль хэдийн баталгаажсан");
  }
  await assertContactFree(userId, c);
  return issueCode({ purpose: "VERIFY_CONTACT", channel: c.channel, target: c.target, userId, ip });
}

/** Кодоор баталгаажуулж утас / имэйлийг шинэчилнэ */
export async function verifyContact(userId: string, c: Contact & { code: string }): Promise<PublicUser> {
  await assertContactFree(userId, c);
  await consumeCode({ purpose: "VERIFY_CONTACT", target: c.target, code: c.code, userId });
  const now = new Date();
  const user = await prisma.$transaction(async (tx) => {
    if (c.channel === "phone") await releaseUnverifiedPhone(tx, c.target, userId);
    return tx.user.update({
      where: { id: userId },
      data: c.channel === "phone" ? { phone: c.target, phoneVerifiedAt: now } : { email: c.target, emailVerifiedAt: now },
    });
  });
  return toPublicUser(user);
}

/** Нууц үг солиход одоогийн төхөөрөмжөөс бусад бүх session цуцлагдана */
export async function changePassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
  currentRefreshToken: string | undefined,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound("Хэрэглэгч олдсонгүй");

  const ok = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!ok) throw badRequest("Одоогийн нууц үг буруу байна", { currentPassword: ["Одоогийн нууц үг буруу байна"] });

  const passwordHash = await hashPassword(input.newPassword);
  const keepHash = currentRefreshToken ? sha256(currentRefreshToken) : undefined;

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null, ...(keepHash ? { NOT: { tokenHash: keepHash } } : {}) },
      data: { revokedAt: new Date() },
    }),
  ]);
}
