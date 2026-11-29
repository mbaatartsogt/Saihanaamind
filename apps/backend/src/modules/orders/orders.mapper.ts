import {
  PAYMENT_METHOD_INFO,
  type BankLink,
  type BankTransferInfo,
  type OrderDto,
  type OrderSummaryDto,
  type PaymentDto,
  type PaymentMethod,
} from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";
import { getProvider } from "../payments/providers/index.js";

export const orderInclude = {
  items: { include: { product: { select: { slug: true } } } },
  payments: { orderBy: { createdAt: "desc" }, take: 1 },
} satisfies Prisma.OrderInclude;

export type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;
type PaymentRow = OrderWithRelations["payments"][number];

export function toPaymentDto(p: PaymentRow): PaymentDto {
  const provider = getProvider(p.provider);
  const method = provider.method as PaymentMethod;
  const data = (p.providerData ?? {}) as Record<string, unknown>;
  return {
    method,
    kind: PAYMENT_METHOD_INFO[method].kind,
    status: p.status,
    amount: p.amount,
    qrImage: p.qrImage,
    qrText: p.qrText,
    redirectUrl: p.redirectUrl,
    bank:
      method === "BANK_TRANSFER" && typeof data.accountNumber === "string"
        ? (data as unknown as BankTransferInfo)
        : null,
    appPhone: method === "STOREPAY" && typeof data.phone === "string" ? data.phone : null,
    shortUrl: p.shortUrl,
    deeplinks: Array.isArray(p.deeplinks) ? (p.deeplinks as unknown as BankLink[]) : [],
    expiresAt: p.expiresAt.toISOString(),
    paidAt: p.paidAt?.toISOString() ?? null,
    mock: !!provider.simulate,
  };
}

export function toOrderDto(o: OrderWithRelations): OrderDto {
  const iso = (d: Date | null) => d?.toISOString() ?? null;
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: getProvider(o.paymentMethod).method,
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
    shipping: {
      name: o.shippingName,
      phone: o.shippingPhone,
      city: o.shippingCity,
      district: o.shippingDistrict,
      khoroo: o.shippingKhoroo,
      detail: o.shippingDetail,
    },
    items: o.items.map((i) => ({
      productSlug: i.product?.slug ?? null,
      name: i.productName,
      variantName: i.variantName,
      sku: i.sku,
      imageUrl: i.imageUrl,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    payment: o.payments[0] ? toPaymentDto(o.payments[0]) : null,
  };
}

export function toOrderSummary(o: Prisma.OrderGetPayload<{ include: { items: true } }>): OrderSummaryDto {
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
    total: o.total,
    itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    images: o.items.map((i) => i.imageUrl).filter((u): u is string => !!u).slice(0, 4),
    firstItemName: o.items[0]?.productName ?? "",
  };
}
