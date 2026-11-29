import { z } from "zod";
import { normalizePhone } from "../format.js";

export const emailSchema = z
  .string({ error: "Имэйл хаяг оруулна уу" })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Имэйл хаяг буруу байна" }).max(254));

export const phoneSchema = z
  .string({ error: "Утасны дугаар оруулна уу" })
  .trim()
  .transform(normalizePhone)
  .pipe(z.string().regex(/^[6-9]\d{7}$/, { error: "Утасны дугаар 8 оронтой байх ёстой (жишээ: 99112233)" }));

export const passwordSchema = z
  .string({ error: "Нууц үг оруулна уу" })
  .min(8, { error: "Нууц үг хамгийн багадаа 8 тэмдэгт байна" })
  .max(72, { error: "Нууц үг хэт урт байна" })
  .regex(/[A-Za-zА-Яа-яӨөҮүЁё]/, { error: "Нууц үгэнд дор хаяж 1 үсэг байх ёстой" })
  .regex(/\d/, { error: "Нууц үгэнд дор хаяж 1 тоо байх ёстой" });

export const nameSchema = z
  .string({ error: "Нэр оруулна уу" })
  .trim()
  .min(2, { error: "Нэр хамгийн багадаа 2 тэмдэгт байна" })
  .max(80, { error: "Нэр хэт урт байна" });

export const idParamSchema = z.object({
  id: z.string().min(1).max(64),
});

/** Хоосон string-ийг undefined болгоно (optional input-д) */
export const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
