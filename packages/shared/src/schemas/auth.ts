import { z } from "zod";
import { normalizePhone } from "../format.js";
import { emailSchema, nameSchema, passwordSchema, phoneSchema } from "./common.js";

/** Бүртгэл, нууц үг сэргээх, баталгаажуулалтын суваг */
export const CONTACT_CHANNELS = ["phone", "email"] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

export const OTP_LENGTH = 6;

export const otpCodeSchema = z
  .string({ error: "Баталгаажуулах код оруулна уу" })
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), { error: `${OTP_LENGTH} оронтой код оруулна уу` });

/** Суваг + утас эсвэл имэйл (сонгосон сувгийн талбар заавал) */
const contactShape = {
  channel: z.enum(CONTACT_CHANNELS, { error: "Утас эсвэл имэйл сонгоно уу" }),
  phone: z.string().optional(),
  email: z.string().optional(),
};

type ContactFields = { channel: ContactChannel; phone?: string; email?: string };

function withContact<T extends z.ZodRawShape>(extra: T) {
  return z
    .object({ ...contactShape, ...extra })
    .superRefine((v, ctx) => {
      const c = v as unknown as ContactFields;
      const r = (c.channel === "phone" ? phoneSchema : emailSchema).safeParse(c[c.channel] ?? "");
      if (!r.success) ctx.addIssue({ code: "custom", path: [c.channel], message: r.error.issues[0]?.message ?? "Буруу байна" });
    })
    .transform((v) => {
      const c = v as unknown as ContactFields;
      const target = c.channel === "phone" ? normalizePhone(c.phone ?? "") : (c.email ?? "").trim().toLowerCase();
      return { ...v, target };
    });
}

/** Код илгээх — бүртгэл эсвэл нууц үг сэргээх */
export const OTP_PURPOSES = ["register", "reset"] as const;
export type OtpPurposeInput = (typeof OTP_PURPOSES)[number];

export const sendOtpSchema = withContact({ purpose: z.enum(OTP_PURPOSES) });
export type SendOtpInput = z.input<typeof sendOtpSchema>;

export interface SendOtpResponse {
  channel: ContactChannel;
  /** Нууцалсан хаяг: 9911-**33, b***@gmail.com */
  sentTo: string;
  expiresInSeconds: number;
  resendInSeconds: number;
  /** Зөвхөн хөгжүүлэлтийн орчинд, SMS/SMTP тохируулаагүй үед — production-д хэзээ ч ирэхгүй */
  devCode?: string;
}

/** Бүртгэл: нэр, нууц үг + сонгосон суваг руу ирсэн код */
export const registerSchema = withContact({
  name: nameSchema,
  password: passwordSchema,
  code: otpCodeSchema,
});
export type RegisterInput = z.input<typeof registerSchema>;

/** Бүртгэлийн эхний алхам (код авахаас өмнө) — клиент талын шалгалт */
export const registerDetailsSchema = withContact({ name: nameSchema, password: passwordSchema });
export type RegisterDetailsInput = z.input<typeof registerDetailsSchema>;

/** Нэвтрэх: имэйл эсвэл утасны дугаар */
export const loginSchema = z.object({
  login: z
    .string({ error: "Имэйл эсвэл утасны дугаар оруулна уу" })
    .trim()
    .min(1, { error: "Имэйл эсвэл утасны дугаар оруулна уу" })
    .max(254),
  password: z.string({ error: "Нууц үг оруулна уу" }).min(1, { error: "Нууц үг оруулна уу" }).max(72),
});
export type LoginInput = z.input<typeof loginSchema>;

/** "99112233", "+976 9911 2233" → утас; "@" агуулбал имэйл */
export function parseLogin(login: string): { kind: "email"; value: string } | { kind: "phone"; value: string } | null {
  const v = login.trim();
  if (v.includes("@")) {
    const r = emailSchema.safeParse(v);
    return r.success ? { kind: "email", value: r.data } : null;
  }
  const r = phoneSchema.safeParse(v);
  return r.success ? { kind: "phone", value: r.data } : null;
}

/** Нууц үг сэргээх: ирсэн код + шинэ нууц үг */
export const resetPasswordSchema = withContact({ code: otpCodeSchema, password: passwordSchema });
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;

/** Профайл: имэйл/утас нэмэх, солих, баталгаажуулах */
export const sendContactCodeSchema = withContact({});
export type SendContactCodeInput = z.input<typeof sendContactCodeSchema>;

export const verifyContactSchema = withContact({ code: otpCodeSchema });
export type VerifyContactInput = z.input<typeof verifyContactSchema>;

/** Аль суваг ашиглах боломжтой (SMS үйлчилгээ тохируулсан эсэх) */
export interface AuthChannelsResponse {
  phone: boolean;
  email: boolean;
}
