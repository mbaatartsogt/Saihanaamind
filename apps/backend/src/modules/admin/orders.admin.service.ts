import {
  ADMIN_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS,
  type AdminOrderDetail,
  type AdminOrderListQuery,
  type AdminOrderRow,
  type OrderStatus,
  type Paginated,
} from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";
import { conflict, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import { cancelOrder } from "../orders/orders.service.js";
import { releaseCoupon, restoreOrderStock } from "../orders/stock.js";
import { confirmManualPayment, logEvent, verifyPayment } from "../payments/payments.service.js";
import { getProvider } from "../payments/providers/index.js";

const rowSelect = {
  id: true,
  orderNumber: true,
  status: true,
  paymentMethod: true,
  total: true,
  shippingName: true,
  shippingPhone: true,
  shippingCity: true,
  createdAt: true,
  paidAt: true,
  _count: { select: { items: true } },
  payments: { orderBy: { createdAt: "desc" }, select: { status: true } },
} satisfies Prisma.OrderSelect;

type RowData = Prisma.OrderGetPayload<{ select: typeof rowSelect }>;

/** Цуцлагдсан мөртлөө төлбөр нь буцаагдаагүй → админ буцаан олголт хийх ёстой */
const needsAttention = (status: OrderStatus, payments: { status: string }[]) =>
  status === "CANCELLED" && payments.some((p) => p.status === "PAID");

function toRow(o: RowData): AdminOrderRow {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: getProvider(o.paymentMethod).method,
    total: o.total,
    itemCount: o._count.items,
    customerName: o.shippingName,
    customerPhone: o.shippingPhone,
    city: o.shippingCity,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    paymentStatus: o.payments[0]?.status ?? null,
    needsAttention: needsAttention(o.status, o.payments),
  };
}

type ListInput = Omit<Partial<AdminOrderListQuery>, "from" | "to" | "page" | "limit"> & {
  from?: Date | null;
  to?: Date | null;
  page: number;
  limit: number;
};

export async function listOrders(query: ListInput): Promise<Paginated<AdminOrderRow>> {
  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.attention) Object.assign(where, { status: "CANCELLED", payments: { some: { status: "PAID" } } });
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: query.from } : {}),
      // "хүртэл" огноог тухайн өдрийн төгсгөл хүртэл оруулна
      ...(query.to ? { lt: new Date(query.to.getTime() + 24 * 60 * 60 * 1000) } : {}),
    };
  }
  if (query.q) {
    const q = query.q;
    const digits = q.replace(/\D/g, "");
    where.OR = [
      { orderNumber: { contains: q.toUpperCase() } },
      { shippingName: { contains: q, mode: "insensitive" } },
      { user: { email: { contains: q.toLowerCase() } } },
      ...(digits.length >= 4 ? [{ shippingPhone: { contains: digits } }] : []),
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: rowSelect,
    }),
    prisma.order.count({ where }),
  ]);
  return {
    items: rows.map(toRow),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

export async function getOrderDetail(orderNumber: string): Promise<AdminOrderDetail> {
  const o = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: { include: { product: { select: { slug: true } } } },
      payments: { orderBy: { createdAt: "desc" } },
      paymentEvents: { orderBy: { createdAt: "desc" }, take: 100 },
    },
  });
  if (!o) throw notFound("Захиалга олдсонгүй");
  const iso = (d: Date | null) => d?.toISOString() ?? null;

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: getProvider(o.paymentMethod).method,
    canConfirmPayment:
      (o.status === "PENDING" || o.status === "CANCELLED") &&
      o.payments.some((p) => p.provider === "BANK_TRANSFER" && p.status !== "PAID" && p.status !== "REFUNDED") &&
      !o.payments.some((p) => p.status === "PAID"),
    allowedTransitions: ADMIN_ORDER_TRANSITIONS[o.status],
    needsAttention: needsAttention(o.status, o.payments),
    createdAt: o.createdAt.toISOString(),
    paidAt: iso(o.paidAt),
    shippedAt: iso(o.shippedAt),
    deliveredAt: iso(o.deliveredAt),
    cancelledAt: iso(o.cancelledAt),
    cancelReason: o.cancelReason,
    expiresAt: iso(o.expiresAt),
    subtotal: o.subtotal,
    discount: o.discount,
    shippingFee: o.shippingFee,
    total: o.total,
    couponCode: o.couponCode,
    note: o.note,
    customer: o.user,
    shipping: {
      name: o.shippingName,
      phone: o.shippingPhone,
      city: o.shippingCity,
      district: o.shippingDistrict,
      khoroo: o.shippingKhoroo,
      detail: o.shippingDetail,
    },
    items: o.items.map((i) => ({
      productId: i.productId,
      productSlug: i.product?.slug ?? null,
      name: i.productName,
      variantName: i.variantName,
      sku: i.sku,
      imageUrl: i.imageUrl,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    payments: o.payments.map((p) => ({
      id: p.id,
      provider: getProvider(p.provider).method,
      invoiceId: p.invoiceId,
      status: p.status,
      amount: p.amount,
      paidAmount: p.paidAmount,
      qpayPaymentId: p.qpayPaymentId,
      createdAt: p.createdAt.toISOString(),
      paidAt: iso(p.paidAt),
      expiresAt: p.expiresAt.toISOString(),
    })),
    events: o.paymentEvents.map((e) => ({
      id: e.id,
      type: e.type,
      payload: e.payload,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

/**
 * Захиалгын төлөв солих. Зөвхөн ADMIN_ORDER_TRANSITIONS-д зөвшөөрсөн шилжилт.
 * Бүх өөрчлөлт нөхцөлт update (status = хуучин төлөв)-ээр хийгдэх тул зэрэгцээ үйлдэлд найдвартай.
 */
export async function changeStatus(
  orderNumber: string,
  to: OrderStatus,
  reason: string | undefined,
  adminId: string,
  ip?: string,
): Promise<AdminOrderDetail> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { id: true, status: true, couponId: true },
  });
  if (!order) throw notFound("Захиалга олдсонгүй");
  const from = order.status;
  if (!ADMIN_ORDER_TRANSITIONS[from].includes(to)) {
    throw conflict(`"${ORDER_STATUS_LABELS[from]}" төлөвөөс "${ORDER_STATUS_LABELS[to]}" руу шилжүүлэх боломжгүй`, "INVALID_TRANSITION");
  }

  if (to === "CANCELLED" && from === "PENDING") {
    // Төлбөрийг QPay-ээс шалгаад, нөөц/купон буцааж, нэхэмжлэхийг цуцална
    const r = await cancelOrder({ id: order.id }, reason ?? "Админ цуцалсан");
    if (r === "paid") throw conflict("Энэ захиалгын төлбөр яг одоо төлөгдсөн байна. Хуудсаа шинэчилнэ үү.", "ALREADY_PAID");
    if (r === "not-pending") throw conflict("Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.", "STALE");
  } else if (to === "CANCELLED") {
    // Төлөгдсөн захиалга цуцлах: нөөц, купон, борлуулсан тоог буцаана. Төлбөр PAID хэвээр → буцаан олголт хүлээнэ.
    await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: from },
        data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: reason ?? "Админ цуцалсан" },
      });
      if (updated.count === 0) throw conflict("Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.", "STALE");
      await restoreOrderStock(tx, order.id);
      await releaseCoupon(tx, order.couponId);
      const items = await tx.orderItem.findMany({
        where: { orderId: order.id, productId: { not: null } },
        select: { productId: true, quantity: true },
      });
      for (const i of items) {
        await tx.product.updateMany({
          where: { id: i.productId!, soldCount: { gte: i.quantity } },
          data: { soldCount: { decrement: i.quantity } },
        });
      }
    });
  } else {
    const now = new Date();
    const data: Prisma.OrderUpdateManyMutationInput = { status: to };
    if (to === "SHIPPED") data.shippedAt = now;
    if (to === "DELIVERED") {
      data.deliveredAt = now;
    }
    const updated = await prisma.order.updateMany({ where: { id: order.id, status: from }, data });
    if (updated.count === 0) throw conflict("Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.", "STALE");
  }

  await logEvent(prisma, "ORDER_STATUS_CHANGED", { orderId: order.id, payload: { from, to, reason, adminId }, ip });
  logger.info({ orderNumber, from, to, adminId }, "Админ захиалгын төлөв өөрчиллөө");
  return getOrderDetail(orderNumber);
}

/** Хүлээгдэж буй захиалгын төлбөрийг QPay-ээс гараар шалгах */
export async function checkPayment(orderNumber: string, ip?: string): Promise<AdminOrderDetail> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payments: { where: { status: "PENDING" } } },
  });
  if (!order) throw notFound("Захиалга олдсонгүй");
  for (const p of order.payments) {
    const r = await verifyPayment(p, "poll", ip);
    if (r.paid) break;
  }
  return getOrderDetail(orderNumber);
}

/**
 * Цуцлагдсан захиалгын төлбөрийг (банкаар/QPay-ээр гараар) буцаан олгосныг бүртгэнэ.
 * Мөнгө шилжүүлэлтийг энэ үйлдэл хийхгүй — зөвхөн бүртгэл.
 */
export async function markRefunded(orderNumber: string, adminId: string, ip?: string): Promise<AdminOrderDetail> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { id: true, status: true, payments: { where: { status: "PAID" }, select: { id: true, paidAmount: true, amount: true } } },
  });
  if (!order) throw notFound("Захиалга олдсонгүй");
  if (order.status !== "CANCELLED") throw conflict("Зөвхөн цуцлагдсан захиалгын төлбөрийг буцаан олгоно", "NOT_CANCELLED");
  if (order.payments.length === 0) throw conflict("Буцаан олгох төлбөр алга", "NOTHING_TO_REFUND");

  const now = new Date();
  for (const p of order.payments) {
    const r = await prisma.payment.updateMany({ where: { id: p.id, status: "PAID" }, data: { status: "REFUNDED", refundedAt: now } });
    if (r.count) {
      await logEvent(prisma, "REFUNDED", {
        paymentId: p.id,
        orderId: order.id,
        payload: { amount: p.paidAmount ?? p.amount, adminId },
        ip,
      });
    }
  }
  return getOrderDetail(orderNumber);
}

/** Дансаар шилжүүлсэн төлбөрийг гараар баталгаажуулах (хуулгаас шалгасны дараа) */
export async function confirmPayment(
  orderNumber: string,
  amount: number,
  note: string | undefined,
  adminId: string,
  ip?: string,
): Promise<AdminOrderDetail> {
  const order = await prisma.order.findUnique({ where: { orderNumber }, select: { id: true } });
  if (!order) throw notFound("Захиалга олдсонгүй");
  await confirmManualPayment(order.id, amount, adminId, note, ip);
  logger.info({ orderNumber, amount, adminId }, "Админ дансны шилжүүлгийг баталгаажууллаа");
  return getOrderDetail(orderNumber);
}
