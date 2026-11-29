import { Router } from "express";
import { z } from "zod";
import {
  addCartItemSchema,
  cartItemParamSchema,
  cartQuoteSchema,
  CITIES,
  mergeCartSchema,
  updateCartItemSchema,
  validateCouponSchema,
} from "@volt/shared";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { priceCart } from "../pricing/pricing.service.js";
import * as cart from "./cart.service.js";

export const cartRouter = Router();

const cartQuery = z.object({
  couponCode: z.string().trim().toUpperCase().max(40).optional().transform((v) => (v ? v : undefined)),
  city: z.enum(CITIES).optional(),
});

/** Сагсны дүнг тооцоолох — зочин (items илгээнэ) болон нэвтэрсэн хэрэглэгч хоёуланд */
cartRouter.post("/quote", optionalAuth, validate({ body: cartQuoteSchema }), async (req, res) => {
  const { items, couponCode, city } = req.body as z.infer<typeof cartQuoteSchema>;
  const userId = req.user?.id;
  if (!items && userId) return res.json({ cart: await cart.getCart(userId, { couponCode, city }) });
  res.json({ cart: await priceCart(items ?? [], { couponCode, city, userId }) });
});

cartRouter.use(requireAuth);

cartRouter.get("/", validate({ query: cartQuery }), async (req, res) => {
  res.json({ cart: await cart.getCart(req.user!.id, req.validatedQuery as z.infer<typeof cartQuery>) });
});

cartRouter.post("/items", validate({ body: addCartItemSchema }), async (req, res) => {
  res.status(201).json({ cart: await cart.addItem(req.user!.id, req.body.variantId, req.body.quantity) });
});

cartRouter.patch("/items/:variantId", validate({ params: cartItemParamSchema, body: updateCartItemSchema }), async (req, res) => {
  res.json({ cart: await cart.updateItem(req.user!.id, req.params.variantId as string, req.body.quantity) });
});

cartRouter.delete("/items/:variantId", validate({ params: cartItemParamSchema }), async (req, res) => {
  res.json({ cart: await cart.removeItem(req.user!.id, req.params.variantId as string) });
});

cartRouter.delete("/", async (req, res) => {
  res.json({ cart: await cart.clear(req.user!.id) });
});

cartRouter.post("/merge", validate({ body: mergeCartSchema }), async (req, res) => {
  res.json({ cart: await cart.merge(req.user!.id, req.body.items) });
});

export const couponsRouter = Router();

/** Купон шалгах: items өгвөл тэдгээрээр, үгүй бол нэвтэрсэн хэрэглэгчийн сагсаар */
couponsRouter.post("/validate", optionalAuth, validate({ body: validateCouponSchema }), async (req, res) => {
  const { code, items } = req.body as z.infer<typeof validateCouponSchema>;
  const userId = req.user?.id;
  const view =
    !items && userId ? await cart.getCart(userId, { couponCode: code }) : await priceCart(items ?? [], { couponCode: code, userId });

  if (view.coupon) {
    return res.json({ valid: true, coupon: view.coupon, cart: view, message: "Купон амжилттай хэрэглэгдлээ" });
  }
  res.status(422).json({
    valid: false,
    error: { code: "INVALID_COUPON", message: view.couponError ?? "Купон код буруу байна" },
  });
});
