import { randomInt } from "node:crypto";
import type { CreateOrderResponse, OrderDto, PaymentMethod } from "@volt/shared";
import { env } from "../../config/env.js";
import { AppError, badRequest, conflict, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma, type TxClient } from "../../lib/prisma.js";
import { recomputeProductAggregates } from "../../lib/productStats.js";
import { cancelInvoicesAtProvider, createInvoiceForOrder, logEvent, verifyPayment } from "../payments/payments.service.js";
import { isEnabled } from "../payments/providers/index.js";
import { priceCart } from "../pricing/pricing.service.js";
import { orderInclude, toOrderDto, toOrderSummary } from "./orders.mapper.js";
import { releaseCoupon, restoreOrderStock } from "./stock.js";

/** VT + YYMMDD + 5 оронтой санамсаргүй тоо → VT26112704815 */
async function generateOrderNumber(tx: TxClient) {
  const d = new Date();
  const date = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  for (let i = 0; i < 8; i++) {
    const candidate = `VT${date}${String(randomInt(0, 100000)).padStart(5, "0")}`;
    const exists = await tx.order.findUnique({ where: { orderNumber: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  throw new AppError(500, "Захиалгын дугаар үүсгэж чадсангүй", "ORDER_NUMBER");
}

export interface CreateOrderInput {
  addressId: string;
  note?: string;
  couponCode?: string;
  paymentMethod?: PaymentMethod;
  /** StorePay-д бүртгэлтэй утас */
  paymentPhone?: string;
}

/**
 * Захиалга үүсгэх:
 *  1. Үнийг серверийн сагснаас ДАХИН тооцоолно (frontend-ийн үнэд итгэхгүй)
 *  2. Нэг transaction дотор: нөөц хасах (stock >= qty нөхцөлтэй), купон ашиглах, захиалга үүсгэх, сагс хоослох
 *  3. Transaction амжилттай болсны дараа сонгосон хэрэгслээр нэхэмжлэх үүсгэнэ
 */
export async function createOrder(
  userId: string,
  input: CreateOrderInput,
  ip?: string,
  app = false,
): Promise<CreateOrderResponse> {
  const address = await prisma.address.findFirst({ where: { id: input.addressId, userId } });
  if (!address) throw notFound("Хүргэлтийн хаяг олдсонгүй");
  const paymentMethod = input.paymentMethod ?? "QPAY";
  if (!isEnabled(paymentMethod)) {
    throw badRequest("Энэ төлбөрийн хэрэгсэл одоогоор боломжгүй байна", { paymentMethod: ["Өөр хэрэгсэл сонгоно уу"] });
  }

  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true, items: { orderBy: { createdAt: "asc" }, select: { variantId: true, quantity: true } } },
  });
  if (!cart || cart.items.length === 0) throw badRequest("Сагс хоосон байна");

  const orderId = await prisma.$transaction(
    async (tx) => {
      const view = await priceCart(cart.items, { couponCode: input.couponCode, city: address.city, userId }, tx);

      if (!view.canCheckout) {
        throw conflict("Сагсан дахь зарим барааны нөөц эсвэл үнэ өөрчлөгдсөн байна. Сагсаа шалгана уу.", "CART_CHANGED");
      }
      if (input.couponCode && !view.coupon) {
        throw badRequest(view.couponError ?? "Купон хүчингүй байна", { couponCode: [view.couponError ?? "Купон хүчингүй"] });
      }

      // Нөөц хасах — "stock >= qty" нөхцөлтэй UPDATE нь мөрийг түгжих тул зэрэгцээ захиалгад хэтрүүлж зарахгүй
      for (const item of view.items) {
        const r = await tx.productVariant.updateMany({
          where: { id: item.variantId, isActive: true, stock: { gte: item.billableQuantity } },
          data: { stock: { decrement: item.billableQuantity } },
        });
        if (r.count === 0) throw conflict(`"${item.name}" барааны нөөц хүрэлцэхгүй болсон байна`, "OUT_OF_STOCK");
      }

      // Купоны ашиглалтын хязгаарыг атомаар шалгаж нэмнэ
      let couponId: string | null = null;
      if (view.coupon) {
        const coupon = await tx.coupon.findUniqueOrThrow({ where: { code: view.coupon.code }, select: { id: true } });
        const used = await tx.$executeRaw`
          UPDATE "Coupon" SET "usedCount" = "usedCount" + 1, "updatedAt" = NOW()
          WHERE "id" = ${coupon.id} AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
        if (used === 0) throw conflict("Купоны ашиглах эрх дууссан байна", "COUPON_EXHAUSTED");
        couponId = coupon.id;
      }

      const order = await tx.order.create({
        data: {
          orderNumber: await generateOrderNumber(tx),
          userId,
          status: "PENDING",
          paymentMethod,
          subtotal: view.subtotal,
          discount: view.discount,
          shippingFee: view.shippingFee,
          total: view.total,
          couponId,
          couponCode: view.coupon?.code ?? null,
          shippingName: address.fullName,
          shippingPhone: address.phone,
          shippingCity: address.city,
          shippingDistrict: address.district,
          shippingKhoroo: address.khoroo,
          shippingDetail: address.detail,
          note: input.note ?? null,
          expiresAt: new Date(Date.now() + env.PAYMENT_TTL_MINUTES * 60_000),
          items: {
            create: view.items.map((i) => ({
              productId: i.productId,
              variantId: i.variantId,
              productName: i.name,
              variantName: i.variantName,
              sku: "",
              imageUrl: i.image?.url ?? null,
              unitPrice: i.unitPrice,
              quantity: i.billableQuantity,
              lineTotal: i.lineTotal,
            })),
          },
        },
        select: { id: true },
      });

      // SKU snapshot
      const variants = await tx.productVariant.findMany({
        where: { id: { in: view.items.map((i) => i.variantId) } },
        select: { id: true, sku: true },
      });
      for (const v of variants) {
        await tx.orderItem.updateMany({ where: { orderId: order.id, variantId: v.id }, data: { sku: v.sku } });
      }

      for (const productId of new Set(view.items.map((i) => i.productId))) {
        await recomputeProductAggregates(tx, productId);
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order.id;
    },
    { timeout: 15_000 },
  );

  let paymentError: string | null = null;
  try {
    await createInvoiceForOrder(orderId, ip, { phone: input.paymentPhone, app });
  } catch (err) {
    paymentError = err instanceof AppError ? err.message : "Төлбөрийн нэхэмжлэх үүсгэж чадсангүй";
  }

  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: orderInclude });
  return { order: toOrderDto(order), paymentError };
}

async function findOwned(userId: string, orderNumber: string) {
  const order = await prisma.order.findFirst({ where: { orderNumber, userId }, include: orderInclude });
  if (!order) throw notFound("Захиалга олдсонгүй");
  return order;
}

export async function listOrders(userId: string) {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: true },
  });
  return orders.map(toOrderSummary);
}

export async function getOrder(userId: string, orderNumber: string): Promise<OrderDto> {
  return toOrderDto(await findOwned(userId, orderNumber));
}

/**
 * Захиалга цуцлах (зөвхөн PENDING). Цуцлахаас өмнө төлбөр орсон эсэхийг QPay-ээс шалгана.
 * Нөөц, купоныг буцааж, QPay нэхэмжлэхийг цуцална.
 */
export async function cancelOrder(
  where: { id: string } | { userId: string; orderNumber: string },
  reason: string,
  eventType: "INVOICE_CANCELLED" | "INVOICE_EXPIRED" = "INVOICE_CANCELLED",
): Promise<"cancelled" | "paid" | "not-pending"> {
  const order = await prisma.order.findFirst({
    where: "id" in where ? { id: where.id } : { orderNumber: where.orderNumber, userId: where.userId },
    include: { payments: { where: { status: "PENDING" } } },
  });
  if (!order) throw notFound("Захиалга олдсонгүй");
  if (order.status !== "PENDING") return "not-pending";

  // Хэрэглэгч яг энэ мөчид төлсөн байж магадгүй — эхлээд шалгана
  for (const p of order.payments) {
    const r = await verifyPayment(p, eventType === "INVOICE_EXPIRED" ? "expiry" : "cancel");
    if (r.paid) return "paid";
  }

  const done = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: reason },
    });
    if (updated.count === 0) return false;
    await restoreOrderStock(tx, order.id);
    await releaseCoupon(tx, order.couponId);
    await tx.payment.updateMany({
      where: { orderId: order.id, status: "PENDING" },
      data: { status: eventType === "INVOICE_EXPIRED" ? "EXPIRED" : "CANCELLED" },
    });
    return true;
  });
  if (!done) return "not-pending";

  await cancelInvoicesAtProvider(order.payments, eventType);
  return "cancelled";
}

/** Хэрэглэгч өөрөө цуцлах */
export async function cancelByUser(userId: string, orderNumber: string) {
  const result = await cancelOrder({ userId, orderNumber }, "Хэрэглэгч цуцалсан");
  if (result === "paid") throw conflict("Таны төлбөр төлөгдсөн байна. Захиалгыг цуцлах бол бидэнтэй холбогдоно уу.", "ALREADY_PAID");
  if (result === "not-pending") throw conflict("Зөвхөн төлбөр хүлээгдэж буй захиалгыг цуцлах боломжтой", "NOT_CANCELLABLE");
  return getOrder(userId, orderNumber);
}

/** Хугацаа нь дууссан / үүсгэж чадаагүй нэхэмжлэхийн оронд шинэ нэхэмжлэх үүсгэнэ (ижил хэрэгслээр) */
export async function regenerateInvoice(userId: string, orderNumber: string, ip?: string, app = false): Promise<OrderDto> {
  const order = await findOwned(userId, orderNumber);
  if (order.status !== "PENDING") {
    throw conflict(
      order.status === "CANCELLED" ? "Захиалга цуцлагдсан байна. Сагснаас дахин захиална уу." : "Энэ захиалгын төлбөр аль хэдийн төлөгдсөн",
      "NOT_PENDING",
    );
  }

  const pending = await prisma.payment.findMany({ where: { orderId: order.id, status: "PENDING" } });
  for (const p of pending) {
    if ((await verifyPayment(p, "poll")).paid) return getOrder(userId, orderNumber);
  }
  const active = pending.find((p) => p.expiresAt > new Date());
  if (active) return getOrder(userId, orderNumber);

  // Хуучин нэхэмжлэхийг цуцалж, хугацааг сунгана
  await prisma.payment.updateMany({ where: { orderId: order.id, status: "PENDING" }, data: { status: "EXPIRED" } });
  await cancelInvoicesAtProvider(pending, "INVOICE_EXPIRED");
  await prisma.order.update({
    where: { id: order.id },
    data: { expiresAt: new Date(Date.now() + env.PAYMENT_TTL_MINUTES * 60_000) },
  });
  await createInvoiceForOrder(order.id, ip, { app });
  return getOrder(userId, orderNumber);
}

/**
 * Хугацаа дууссан PENDING захиалгуудыг цуцална (background job).
 * Цуцлахын өмнө төлбөрийг сүүлчийн удаа шалгадаг.
 */
export async function expireStaleOrders(batch = 50) {
  const stale = await prisma.order.findMany({
    where: { status: "PENDING", expiresAt: { lt: new Date() } },
    select: { id: true, orderNumber: true },
    take: batch,
  });
  for (const o of stale) {
    try {
      const r = await cancelOrder({ id: o.id }, "Төлбөрийн хугацаа дууссан", "INVOICE_EXPIRED");
      logger.info({ orderNumber: o.orderNumber, result: r }, "Хугацаа дууссан захиалгыг шалгалаа");
    } catch (err) {
      logger.error({ err, orderNumber: o.orderNumber }, "Захиалгыг хугацаагаар цуцалж чадсангүй");
      await logEvent(prisma, "ERROR", { orderId: o.id, payload: { stage: "expire", error: String(err) } });
    }
  }
  return stale.length;
}
