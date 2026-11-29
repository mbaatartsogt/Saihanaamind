import { Router } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { createOrderSchema, orderNumberParamSchema } from "@volt/shared";
import { env } from "../../config/env.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import * as orders from "./orders.service.js";

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

const createLimiter = rateLimit({
  windowMs: 60_000,
  limit: env.NODE_ENV === "test" ? 1000 : 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  // Нэвтэрсэн хэрэглэгчээр, үгүй бол IPv6-д зөв IP-ээр хязгаарлана
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? "0.0.0.0"),
  message: { error: { code: "RATE_LIMITED", message: "Хэт олон захиалга илгээлээ. Түр хүлээнэ үү." } },
});

ordersRouter.post("/", createLimiter, validate({ body: createOrderSchema }), async (req, res) => {
  res.status(201).json(await orders.createOrder(req.user!.id, req.body, req.ip, req.get("x-client") === "mobile"));
});

ordersRouter.get("/", async (req, res) => {
  res.json({ orders: await orders.listOrders(req.user!.id) });
});

ordersRouter.get("/:orderNumber", validate({ params: orderNumberParamSchema }), async (req, res) => {
  res.json({ order: await orders.getOrder(req.user!.id, req.params.orderNumber as string) });
});

ordersRouter.post("/:orderNumber/cancel", validate({ params: orderNumberParamSchema }), async (req, res) => {
  res.json({ order: await orders.cancelByUser(req.user!.id, req.params.orderNumber as string) });
});
