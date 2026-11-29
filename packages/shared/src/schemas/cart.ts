import { z } from "zod";
import { CITIES } from "../constants.js";

/** Нэг барааны сагсанд нэмэх дээд тоо (нөөцөөс гадна) */
export const MAX_QTY_PER_ITEM = 5;
/** Сагсанд байх ялгаатай барааны дээд тоо */
export const MAX_CART_LINES = 30;

const variantId = z.string({ error: "Бараа сонгоно уу" }).min(1).max(64);
const quantity = z.coerce
  .number({ error: "Тоо ширхэг буруу" })
  .int()
  .min(1, { error: "Тоо ширхэг 1-ээс бага байж болохгүй" })
  .max(MAX_QTY_PER_ITEM, { error: `Нэг бараанаас хамгийн ихдээ ${MAX_QTY_PER_ITEM} ширхэг авах боломжтой` });

export const cartLineSchema = z.object({ variantId, quantity });
export type CartLineInput = z.input<typeof cartLineSchema>;

export const addCartItemSchema = cartLineSchema;
export const updateCartItemSchema = z.object({ quantity });

export const cartItemParamSchema = z.object({ variantId });

const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .max(40)
  .optional()
  .transform((v) => (v ? v : undefined));

/** Зочны сагс (localStorage) → нэвтрэхэд серверийн сагс руу нэгтгэнэ */
export const mergeCartSchema = z.object({
  items: z.array(z.object({ variantId, quantity: z.coerce.number().int().min(1).max(99) })).max(MAX_CART_LINES),
});
export type MergeCartInput = z.input<typeof mergeCartSchema>;

/**
 * Сагсны дүнг серверээр тооцуулна.
 *  - items байвал (зочин) тэдгээрийг ашиглана
 *  - items байхгүй ба нэвтэрсэн бол серверийн сагсыг ашиглана
 */
export const cartQuoteSchema = z.object({
  items: z
    .array(z.object({ variantId, quantity: z.coerce.number().int().min(1).max(99) }))
    .max(MAX_CART_LINES)
    .optional(),
  couponCode,
  city: z.enum(CITIES).optional(),
});
export type CartQuoteInput = z.input<typeof cartQuoteSchema>;

export const validateCouponSchema = z.object({
  code: z.string({ error: "Купон код оруулна уу" }).trim().toUpperCase().min(2, { error: "Купон код оруулна уу" }).max(40),
  items: cartQuoteSchema.shape.items,
});
export type ValidateCouponInput = z.input<typeof validateCouponSchema>;
