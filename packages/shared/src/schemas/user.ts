import { z } from "zod";
import { UB_CITY, UB_DISTRICTS, CITIES } from "../constants.js";
import { nameSchema, optionalTrimmed, passwordSchema, phoneSchema } from "./common.js";

/** Нэр л шууд солигдоно; утас, имэйл баталгаажуулалтаар (sendContactCode → verifyContact) */
export const updateProfileSchema = z.object({
  name: nameSchema,
});
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Одоогийн нууц үгээ оруулна уу" }).max(72),
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    error: "Шинэ нууц үг хуучнаасаа өөр байх ёстой",
    path: ["newPassword"],
  });
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const addressSchema = z
  .object({
    label: optionalTrimmed(30),
    fullName: nameSchema,
    phone: phoneSchema,
    city: z.enum(CITIES, { error: "Хот/аймаг сонгоно уу" }),
    district: z
      .string({ error: "Дүүрэг/сум оруулна уу" })
      .trim()
      .min(2, { error: "Дүүрэг/сум оруулна уу" })
      .max(60),
    khoroo: optionalTrimmed(40),
    detail: z
      .string({ error: "Дэлгэрэнгүй хаяг оруулна уу" })
      .trim()
      .min(5, { error: "Байр, орц, давхар, тоотоо дэлгэрэнгүй бичнэ үү" })
      .max(300),
    isDefault: z.boolean().optional().default(false),
  })
  .superRefine((v, ctx) => {
    if (v.city === UB_CITY && !(UB_DISTRICTS as readonly string[]).includes(v.district)) {
      ctx.addIssue({ code: "custom", path: ["district"], message: "Улаанбаатарын дүүрэг сонгоно уу" });
    }
  });
export type AddressInput = z.input<typeof addressSchema>;
