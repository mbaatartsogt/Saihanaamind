import { Router, type Request, type Response } from "express";
import { z } from "zod";
import {
  changePaymentMethodSchema,
  orderNumberParamSchema,
  type PaymentMethodsResponse,
  type PaymentStatusResponse,
} from "@volt/shared";
import { env } from "../../config/env.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { getOrder, regenerateInvoice } from "../orders/orders.service.js";
import { changePaymentMethod, logEvent, toStored, verifyCallbackToken, verifyPayment } from "./payments.service.js";
import { getProvider, methodOptions } from "./providers/index.js";

export const paymentsRouter = Router();

// ───────────── Боломжит төлбөрийн хэрэгслүүд ─────────────

paymentsRouter.get("/methods", (_req, res) => {
  const body: PaymentMethodsResponse = { methods: methodOptions() };
  res.set("Cache-Control", "public, max-age=60").json(body);
});

/** Гар утасны апп-аас ирсэн хүсэлт эсэх */
export const fromApp = (req: Request) => req.get("x-client") === "mobile";

// ───────────── Callback (бүх хэрэгсэл) ─────────────

/** Гарын үсэгтэй (order + token) хүсэлтийн захиалгыг олж, хүлээгдэж буй төлбөрүүдийг шалгана */
async function verifyFromSignal(req: Request, source: "callback" | "return") {
  const orderNumber = String(req.query.order ?? "").toUpperCase();
  const token = String(req.query.token ?? "");
  if (!orderNumber || !token || !verifyCallbackToken(orderNumber, token)) {
    await logEvent(prisma, "ERROR", { payload: { stage: source, reason: "INVALID_TOKEN", orderNumber, query: req.query }, ip: req.ip });
    return { ok: false as const, orderNumber };
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payments: { where: { status: { in: ["PENDING", "EXPIRED", "CANCELLED"] } }, orderBy: { createdAt: "desc" } } },
  });
  if (!order) return { ok: true as const, orderNumber };

  await logEvent(prisma, "CALLBACK_RECEIVED", {
    orderId: order.id,
    paymentId: order.payments[0]?.id,
    payload: { source, query: { ...req.query, token: undefined }, body: req.body ?? null },
    ip: req.ip,
  });

  try {
    // Хамгийн сүүлийн 3 оролдлогыг л шалгана (хэрэгсэл олон удаа сольсон ч)
    for (const p of order.payments.slice(0, 3)) {
      const r = await verifyPayment(p, source, req.ip);
      if (r.paid) break;
    }
  } catch (err) {
    logger.error({ err, orderNumber }, "Callback дээр төлбөр шалгаж чадсангүй");
  }
  return { ok: true as const, orderNumber };
}

/**
 * Төлбөрийн систем төлбөр орох үед энэ URL-ыг дуудна (GET эсвэл POST).
 * Агуулгад ИТГЭХГҮЙ: зөвхөн "шалгах дохио" гэж үзээд төлбөрийн системээс шалгана.
 * Дахин дахин оролдохгүйн тулд (token зөв бол) үргэлж 200 буцаана.
 */
async function handleCallback(req: Request, res: Response) {
  const r = await verifyFromSignal(req, "callback");
  if (!r.ok) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Invalid callback token" } });
    return;
  }
  res.status(200).json({ status: "ok" });
}

// QPay-ийн хуучин зам (өмнө үүссэн нэхэмжлэхүүд) + бусад хэрэгслийн нийтлэг зам
paymentsRouter.get("/qpay/callback", handleCallback);
paymentsRouter.post("/qpay/callback", handleCallback);
paymentsRouter.get("/callback", handleCallback);
paymentsRouter.post("/callback", handleCallback);

/**
 * Карт / SocialPay-ийн хуудаснаас хэрэглэгчийн браузер энд буцаж ирнэ.
 * Төлбөрийг шалгаад захиалгын хуудас руу шилжүүлнэ (тэнд төлөв автоматаар шинэчлэгдэнэ).
 */
paymentsRouter.get("/return", async (req, res) => {
  const r = await verifyFromSignal(req, "return");
  if (req.query.app === "1") {
    // Гар утасны апп руу буцаана (апп-ын in-app browser энэ хаягийг барьж хаагдана)
    const scheme = `${env.MOBILE_APP_SCHEME}://`;
    res.redirect(303, r.ok && r.orderNumber ? `${scheme}orders/${encodeURIComponent(r.orderNumber)}?payment=return` : `${scheme}orders`);
    return;
  }
  const app = env.APP_URL.replace(/\/$/, "");
  const target = r.ok && r.orderNumber ? `${app}/account/orders/${encodeURIComponent(r.orderNumber)}?payment=return` : `${app}/account/orders`;
  res.redirect(303, target);
});

// ───────────── Frontend polling ─────────────

/** Нэг нэхэмжлэхийг төлбөрийн системээс 3 секундээс олон удаа шалгахгүй */
const lastChecked = new Map<string, number>();
const CHECK_INTERVAL_MS = 3000;

paymentsRouter.get("/:orderNumber/status", requireAuth, validate({ params: orderNumberParamSchema }), async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { orderNumber: req.params.orderNumber as string, userId: req.user!.id },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order) throw notFound("Захиалга олдсонгүй");

  let payment = order.payments[0] ?? null;
  if (payment && payment.status === "PENDING" && order.status === "PENDING") {
    const last = lastChecked.get(payment.id) ?? 0;
    if (Date.now() - last >= CHECK_INTERVAL_MS) {
      lastChecked.set(payment.id, Date.now());
      const r = await verifyPayment(payment, "poll", req.ip);
      if (r.paid) {
        lastChecked.delete(payment.id);
        payment = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
      }
    }
  }
  // Санах ой өсөхөөс сэргийлнэ
  if (lastChecked.size > 5000) lastChecked.clear();
  const fresh = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true, expiresAt: true } });

  const body: PaymentStatusResponse = {
    paymentStatus: payment?.status ?? null,
    orderStatus: fresh.status,
    expiresAt: fresh.expiresAt?.toISOString() ?? null,
  };
  res.set("Cache-Control", "no-store").json(body);
});

paymentsRouter.post("/:orderNumber/regenerate", requireAuth, validate({ params: orderNumberParamSchema }), async (req, res) => {
  res.json({ order: await regenerateInvoice(req.user!.id, req.params.orderNumber as string, req.ip, fromApp(req)) });
});

/** Хүлээгдэж буй захиалгын төлбөрийн хэрэгслийг солих */
paymentsRouter.post(
  "/:orderNumber/method",
  requireAuth,
  validate({ params: orderNumberParamSchema, body: changePaymentMethodSchema }),
  async (req, res) => {
    const order = await prisma.order.findFirst({
      where: { orderNumber: req.params.orderNumber as string, userId: req.user!.id },
      select: { id: true },
    });
    if (!order) throw notFound("Захиалга олдсонгүй");
    await changePaymentMethod(order.id, req.body.method, { phone: req.body.paymentPhone, ip: req.ip, app: fromApp(req) });
    res.json({ order: await getOrder(req.user!.id, req.params.orderNumber as string) });
  },
);

// ───────────── Туршилтын төлбөр (зөвхөн mock горимтой хэрэгсэлд, production биш) ─────────────

if (!env.isProd || env.DEMO_MODE) {
  paymentsRouter.post(
    "/mock/:orderNumber/pay",
    requireAuth,
    validate({
      params: orderNumberParamSchema,
      body: z.object({ amount: z.coerce.number().int().positive().optional() }),
    }),
    async (req, res) => {
      const order = await prisma.order.findFirst({
        where: { orderNumber: req.params.orderNumber as string, userId: req.user!.id },
        include: { payments: { where: { status: "PENDING" }, orderBy: { createdAt: "desc" }, take: 1 } },
      });
      const payment = order?.payments[0];
      if (!payment) throw badRequest("Хүлээгдэж буй нэхэмжлэх алга");
      const provider = getProvider(payment.provider);
      if (!provider.simulate) throw conflict("Энэ төлбөрийн хэрэгсэл туршилтын горимд биш байна", "NOT_MOCK");
      provider.simulate(toStored(payment), req.body.amount);
      // Жинхэнэ системийн callback-ийн оронд шууд шалгана (local-д callback ирэхгүй)
      const r = await verifyPayment(payment, "mock", req.ip);
      res.json({ paid: r.paid, mismatch: r.mismatch ?? false });
    },
  );
}
