/**
 * Төлбөрийн логик.
 *
 * Олон төлбөрийн хэрэгсэл (QPay, SocialPay, карт, MonPay, StorePay, данс) — providers/ дотор.
 *
 * Аюулгүй байдлын зарчим:
 *  - Callback ирсэн ч ШУУД итгэхгүй — заавал төлбөрийн системээс шалгана (provider.check)
 *  - Төлсөн дүн захиалгын дүнтэй таарах ёстой (дутуу бол AMOUNT_MISMATCH)
 *  - PENDING → PAID шилжилтийг нөхцөлтэй UPDATE-ээр хийдэг тул давхар callback,
 *    polling зэрэг ирсэн ч зөвхөн нэг удаа бүртгэгдэнэ (idempotent)
 *  - Бүх үйл явдлыг PaymentEvent хүснэгтэд бичнэ
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { PaymentMethod } from "@volt/shared";
import { env } from "../../config/env.js";
import type { Payment, PaymentEventType, Prisma } from "../../generated/prisma/client.js";
import { AppError, conflict, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma, type TxClient } from "../../lib/prisma.js";
import { recomputeProductAggregates } from "../../lib/productStats.js";
import { getProvider, isEnabled, ProviderError, type StoredInvoice } from "./providers/index.js";
import { QPayError } from "./qpay.client.js";

type Db = typeof prisma | TxClient;

export async function logEvent(
  db: Db,
  type: PaymentEventType,
  data: { paymentId?: string | null; orderId?: string | null; payload?: unknown; ip?: string },
) {
  try {
    await db.paymentEvent.create({
      data: {
        type,
        paymentId: data.paymentId ?? null,
        orderId: data.orderId ?? null,
        payload: (data.payload ?? undefined) as Prisma.InputJsonValue | undefined,
        ip: data.ip?.slice(0, 64),
      },
    });
  } catch (err) {
    logger.error({ err, type }, "PaymentEvent бичиж чадсангүй");
  }
}

// ───────────── Callback token ─────────────

export function callbackToken(orderNumber: string) {
  return createHmac("sha256", env.JWT_ACCESS_SECRET).update(`qpay-callback:${orderNumber}`).digest("hex").slice(0, 40);
}

export function verifyCallbackToken(orderNumber: string, token: string) {
  const expected = Buffer.from(callbackToken(orderNumber));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

function signedUrl(path: string, orderNumber: string) {
  const base = env.PUBLIC_API_URL.replace(/\/$/, "");
  return `${base}/api/v1/payments/${path}?order=${encodeURIComponent(orderNumber)}&token=${callbackToken(orderNumber)}`;
}

/** Төлбөрийн систем → сервер (QPay-ийн хуучин замыг хадгалсан) */
const callbackUrl = (method: PaymentMethod, orderNumber: string) =>
  signedUrl(method === "QPAY" ? "qpay/callback" : "callback", orderNumber);

/** Карт / SocialPay-ийн хуудаснаас хэрэглэгчийн браузер буцаж ирэх хаяг (апп-аас бол app=1 → апп руу буцна) */
const returnUrl = (orderNumber: string, app?: boolean) => signedUrl("return", orderNumber) + (app ? "&app=1" : "");

/** Оролдлого бүрийн давтагдашгүй дугаар (Голомтын transactionId гэх мэт) — зөвхөн латин үсэг, тоо */
const attemptRef = (orderNumber: string) => `${orderNumber}${randomBytes(3).toString("hex").toUpperCase()}`;

export const toStored = (p: Pick<Payment, "invoiceId" | "amount" | "providerData">): StoredInvoice => ({
  invoiceId: p.invoiceId,
  amount: p.amount,
  providerData: p.providerData,
});

// ───────────── Нэхэмжлэх үүсгэх ─────────────

/**
 * Захиалгад сонгосон төлбөрийн хэрэгслээр нэхэмжлэх үүсгэнэ.
 * Амжилтгүй бол AppError шиднэ (захиалга хэвээр үлдэж, дахин оролдох / өөр хэрэгсэл сонгох боломжтой).
 * Захиалгын хугацааг тухайн хэрэгслийн хугацаагаар (жишээ нь дансаар — 24 цаг) тохируулна.
 */
export async function createInvoiceForOrder(
  orderId: string,
  ip?: string,
  opts: { phone?: string; app?: boolean } = {},
): Promise<Payment> {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { id: true, orderNumber: true, total: true, shippingPhone: true, paymentMethod: true },
  });
  const provider = getProvider(order.paymentMethod);
  const expiresAt = new Date(Date.now() + provider.ttlMinutes * 60_000);

  try {
    const inv = await provider.create({
      attemptRef: attemptRef(order.orderNumber),
      orderNumber: order.orderNumber,
      amount: order.total,
      description: `SaihanaaMind захиалга ${order.orderNumber}`,
      phone: opts.phone ?? order.shippingPhone,
      callbackUrl: callbackUrl(provider.method, order.orderNumber),
      returnUrl: returnUrl(order.orderNumber, opts.app),
    });

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          orderId: order.id,
          provider: provider.method,
          invoiceId: inv.invoiceId,
          senderInvoiceNo: order.orderNumber,
          amount: order.total,
          qrText: inv.qrText ?? null,
          qrImage: inv.qrImage ?? null,
          shortUrl: inv.shortUrl ?? null,
          deeplinks: (inv.deeplinks ?? []) as unknown as Prisma.InputJsonValue,
          redirectUrl: inv.redirectUrl ?? null,
          providerData: (inv.providerData ?? undefined) as Prisma.InputJsonValue | undefined,
          expiresAt,
        },
      });
      await tx.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { expiresAt } });
      return created;
    });
    await logEvent(prisma, "INVOICE_CREATED", {
      paymentId: payment.id,
      orderId: order.id,
      payload: { provider: provider.method, invoiceId: inv.invoiceId, amount: order.total, mode: provider.mode },
      ip,
    });
    return payment;
  } catch (err) {
    await logEvent(prisma, "INVOICE_CREATE_FAILED", {
      orderId: order.id,
      payload: {
        provider: provider.method,
        error: err instanceof Error ? err.message : String(err),
        code: err instanceof QPayError ? err.code : undefined,
        details: err instanceof ProviderError ? err.details : undefined,
      },
      ip,
    });
    logger.error({ err, orderNumber: order.orderNumber, provider: provider.method }, "Нэхэмжлэх үүсгэж чадсангүй");
    if (err instanceof ProviderError && err.userMessage) throw new AppError(422, err.userMessage, "PAYMENT_DECLINED");
    throw new AppError(502, "Төлбөрийн систем түр ажиллахгүй байна. Хэдэн секундын дараа дахин оролдох эсвэл өөр хэрэгсэл сонгоно уу.", "PAYMENT_PROVIDER_ERROR");
  }
}

// ───────────── Төлбөр шалгах ─────────────

export type VerifySource = "callback" | "poll" | "expiry" | "cancel" | "mock" | "return";

export interface VerifyResult {
  paid: boolean;
  mismatch?: boolean;
}

/**
 * Төлбөрийн системээс шалгаад, төлөгдсөн бөгөөд дүн таарвал PAID болгоно.
 * Хэдэн ч удаа зэрэг дуудсан аюулгүй.
 */
export async function verifyPayment(payment: Payment, source: VerifySource, ip?: string): Promise<VerifyResult> {
  if (payment.status === "PAID") return { paid: true };
  const provider = getProvider(payment.provider);

  let result;
  try {
    result = await provider.check(toStored(payment));
  } catch (err) {
    await logEvent(prisma, "ERROR", {
      paymentId: payment.id,
      orderId: payment.orderId,
      payload: {
        stage: "check",
        provider: provider.method,
        source,
        error: err instanceof Error ? err.message : String(err),
        details: err instanceof ProviderError ? err.details : undefined,
      },
      ip,
    });
    if (source === "callback" || source === "mock") throw err;
    return { paid: false };
  }

  if (!result.paid) {
    // Polling 3 сек тутам ирдэг тул зөвхөн callback-аас ирсэн "төлөгдөөгүй"-г бичнэ
    if (source === "callback" || source === "return") {
      await logEvent(prisma, "CHECK_NOT_PAID", { paymentId: payment.id, orderId: payment.orderId, payload: { source, raw: result.raw ?? null }, ip });
    }
    return { paid: false };
  }

  const paidAmount = Math.round(result.paidAmount);
  if (paidAmount < payment.amount) {
    // Нэг дутуу төлөлтийг олон удаа бичихгүй
    const already = await prisma.paymentEvent.findFirst({
      where: { paymentId: payment.id, type: "AMOUNT_MISMATCH" },
      select: { id: true },
    });
    if (!already) {
      await logEvent(prisma, "AMOUNT_MISMATCH", {
        paymentId: payment.id,
        orderId: payment.orderId,
        payload: { provider: provider.method, expected: payment.amount, paid: paidAmount, raw: result.raw ?? null, source },
        ip,
      });
      logger.warn({ paymentId: payment.id, expected: payment.amount, paid: paidAmount }, "Төлбөрийн дүн таарахгүй байна");
    }
    return { paid: false, mismatch: true };
  }

  await markPaid(payment, `${provider.method}:${result.paymentRef ?? payment.invoiceId}`, paidAmount, source, ip);
  return { paid: true };
}

async function markPaid(
  payment: Payment,
  qpayPaymentId: string,
  paidAmount: number,
  source: VerifySource | "manual",
  ip?: string,
  extra?: Record<string, unknown>,
) {
  const outcome = await prisma.$transaction(async (tx) => {
    // Нөхцөлтэй шилжилт — зөвхөн нэг хүсэлт амжилттай болно
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { status: "PAID", qpayPaymentId, paidAmount, paidAt: new Date() },
    });
    if (updated.count === 0) return "duplicate" as const;

    const order = await tx.order.findUniqueOrThrow({
      where: { id: payment.orderId },
      include: { items: { select: { productId: true, variantId: true, quantity: true } } },
    });

    if (order.status === "PENDING") {
      await tx.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "PAID", paidAt: new Date() } });
    } else if (order.status === "CANCELLED") {
      // Хугацаа дууссаны дараа төлсөн: нөөцийг дахин захиалж чадвал захиалгыг сэргээнэ
      let reserved = true;
      if (order.stockRestored) {
        for (const i of order.items) {
          if (!i.variantId) continue;
          const r = await tx.productVariant.updateMany({
            where: { id: i.variantId, stock: { gte: i.quantity } },
            data: { stock: { decrement: i.quantity } },
          });
          if (r.count === 0) {
            reserved = false;
            break;
          }
        }
      }
      if (!reserved) {
        // Transaction-ыг буцаахгүй (төлбөрийг заавал бүртгэнэ) — нөөцийн хасалтыг гараар засна
        throw new PaidAfterCancelError();
      }
      await tx.order.update({
        where: { id: order.id },
        data: { status: "PAID", paidAt: new Date(), stockRestored: false, cancelledAt: null, cancelReason: null },
      });
      // Цуцлахад буцаасан купоны хэрэглээг сэргээнэ
      if (order.couponId) await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { increment: 1 } } });
    } else {
      return "already-progressed" as const;
    }

    for (const i of order.items) {
      if (i.productId) await tx.product.update({ where: { id: i.productId }, data: { soldCount: { increment: i.quantity } } });
    }
    for (const productId of new Set(order.items.map((i) => i.productId).filter((p): p is string => !!p))) {
      await recomputeProductAggregates(tx, productId);
    }
    return "paid" as const;
  }).catch(async (err) => {
    if (err instanceof PaidAfterCancelError) {
      // Төлбөрийг PAID гэж бүртгээд, захиалгыг админ шийдэхээр үлдээнэ (буцаан олголт эсвэл нөөц нэмэх)
      await prisma.payment.updateMany({
        where: { id: payment.id, status: { not: "PAID" } },
        data: { status: "PAID", qpayPaymentId, paidAmount, paidAt: new Date() },
      });
      return "paid-after-cancel" as const;
    }
    throw err;
  });

  if (outcome === "duplicate") {
    await logEvent(prisma, "DUPLICATE_IGNORED", { paymentId: payment.id, orderId: payment.orderId, payload: { source, qpayPaymentId }, ip });
  } else if (outcome === "paid-after-cancel") {
    await logEvent(prisma, "ERROR", {
      paymentId: payment.id,
      orderId: payment.orderId,
      payload: { reason: "PAID_AFTER_CANCEL_OUT_OF_STOCK", source, qpayPaymentId, paidAmount },
      ip,
    });
    logger.error({ paymentId: payment.id }, "Цуцлагдсан захиалгад төлбөр орсон, нөөц хүрэлцэхгүй — админ шалгах шаардлагатай");
  } else {
    await logEvent(prisma, source === "manual" ? "MANUAL_CONFIRMED" : "CHECK_PAID", {
      paymentId: payment.id,
      orderId: payment.orderId,
      payload: { source, provider: payment.provider, paymentRef: qpayPaymentId, paidAmount, outcome, ...extra },
      ip,
    });
  }
}

class PaidAfterCancelError extends Error {}

/** Хүлээгдэж буй нэхэмжлэхүүдийг төлбөрийн систем дээр цуцална (алдааг залгина) */
export async function cancelInvoicesAtProvider(
  payments: Pick<Payment, "id" | "orderId" | "invoiceId" | "provider" | "amount" | "providerData">[],
  type: "INVOICE_CANCELLED" | "INVOICE_EXPIRED",
) {
  for (const p of payments) {
    const provider = getProvider(p.provider);
    try {
      await provider.cancel?.(toStored(p));
    } catch (err) {
      logger.warn({ err, invoiceId: p.invoiceId, provider: p.provider }, "Нэхэмжлэх цуцалж чадсангүй");
    }
    await logEvent(prisma, type, { paymentId: p.id, orderId: p.orderId, payload: { provider: p.provider, invoiceId: p.invoiceId } });
  }
}

/**
 * Хүлээгдэж буй захиалгын төлбөрийн хэрэгслийг солих.
 * Хуучин нэхэмжлэхийг эхлээд шалгана (яг энэ мөчид төлсөн байж болно), дараа нь цуцалж шинийг үүсгэнэ.
 */
export async function changePaymentMethod(
  orderId: string,
  method: PaymentMethod,
  opts: { phone?: string; ip?: string; app?: boolean } = {},
): Promise<"changed" | "paid"> {
  if (!isEnabled(method)) throw conflict("Энэ төлбөрийн хэрэгсэл одоогоор боломжгүй байна", "METHOD_DISABLED");
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, paymentMethod: true, payments: { where: { status: "PENDING" } } },
  });
  if (!order) throw notFound("Захиалга олдсонгүй");
  if (order.status !== "PENDING") throw conflict("Зөвхөн төлбөр хүлээгдэж буй захиалгын хэрэгслийг солино", "NOT_PENDING");

  for (const p of order.payments) {
    if ((await verifyPayment(p, "poll", opts.ip)).paid) return "paid";
  }

  await prisma.$transaction([
    prisma.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } }),
    prisma.order.update({ where: { id: orderId }, data: { paymentMethod: method } }),
  ]);
  await cancelInvoicesAtProvider(order.payments, "INVOICE_CANCELLED");
  await logEvent(prisma, "METHOD_CHANGED", { orderId, payload: { from: order.paymentMethod, to: method }, ip: opts.ip });
  await createInvoiceForOrder(orderId, opts.ip, { phone: opts.phone, app: opts.app });
  return "changed";
}

/**
 * Дансаар шилжүүлсэн төлбөрийг админ гараар баталгаажуулна.
 * Хугацаа дууссан (цуцлагдсан) захиалгад ч болно — markPaid нөөцийг дахин захиалж сэргээнэ.
 */
export async function confirmManualPayment(
  orderId: string,
  amount: number,
  adminId: string,
  note?: string,
  ip?: string,
): Promise<void> {
  const payment = await prisma.payment.findFirst({
    where: { orderId, provider: "BANK_TRANSFER", status: { in: ["PENDING", "EXPIRED", "CANCELLED"] } },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) throw conflict("Баталгаажуулах дансны шилжүүлэг алга", "NO_BANK_TRANSFER");
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, select: { status: true } });
  if (order.status !== "PENDING" && order.status !== "CANCELLED") throw conflict("Захиалгын төлбөр аль хэдийн баталгаажсан", "ALREADY_PAID");
  if (amount < payment.amount) {
    throw new AppError(422, `Орсон дүн захиалгын дүнгээс (${payment.amount.toLocaleString("en-US")}₮) бага байна`, "AMOUNT_MISMATCH", {
      amount: ["Захиалгын дүнгээс бага байна"],
    });
  }
  await markPaid(payment, `BANK_TRANSFER:${payment.invoiceId}`, amount, "manual", ip, { adminId, note });
}
