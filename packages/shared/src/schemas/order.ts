import { paymentMethodSchema, paymentPhoneSchema, type BankTransferInfo, type PaymentKind, type PaymentMethod } from "./payment.js";
import { z } from "zod";
import type { OrderStatus } from "../constants.js";

export const createOrderSchema = z.object({
  paymentMethod: paymentMethodSchema.default("QPAY"),
  /** StorePay-д бүртгэлтэй утас (хоосон бол хүргэлтийн утас) */
  paymentPhone: paymentPhoneSchema,
  addressId: z.string({ error: "Хүргэлтийн хаяг сонгоно уу" }).min(1, { error: "Хүргэлтийн хаяг сонгоно уу" }).max(64),
  note: z
    .string()
    .trim()
    .max(500, { error: "Тэмдэглэл 500 тэмдэгтээс хэтрэхгүй" })
    .optional()
    .transform((v) => (v ? v : undefined)),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .optional()
    .transform((v) => (v ? v : undefined)),
});
export type CreateOrderInput = z.input<typeof createOrderSchema>;

export const orderNumberParamSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^VT\d{6}[0-9A-Z]{4,8}$/, { error: "Захиалгын дугаар буруу" }),
});

export type PaymentStatus = "PENDING" | "PAID" | "CANCELLED" | "EXPIRED" | "FAILED" | "REFUNDED";

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Хүлээгдэж буй",
  PAID: "Төлөгдсөн",
  CANCELLED: "Цуцлагдсан",
  EXPIRED: "Хугацаа дууссан",
  FAILED: "Амжилтгүй",
  REFUNDED: "Буцаан олгосон",
};

export interface BankLink {
  name: string;
  description: string;
  logo: string | null;
  link: string;
}

export interface PaymentDto {
  method: PaymentMethod;
  kind: PaymentKind;
  status: PaymentStatus;
  amount: number;
  qrImage: string | null;
  qrText: string | null;
  /** Картын / SocialPay төлбөрийн хуудас */
  redirectUrl: string | null;
  /** Дансаар шилжүүлэх үед */
  bank: BankTransferInfo | null;
  /** StorePay — хүсэлт илгээсэн утас */
  appPhone: string | null;
  shortUrl: string | null;
  deeplinks: BankLink[];
  expiresAt: string;
  paidAt: string | null;
  /** Туршилтын (mock) горимд "төлсөн болгох" товч харуулна */
  mock: boolean;
}

export interface OrderItemDto {
  productSlug: string | null;
  name: string;
  variantName: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderDto {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  expiresAt: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  note: string | null;
  shipping: {
    name: string;
    phone: string;
    city: string;
    district: string;
    khoroo: string | null;
    detail: string;
  };
  items: OrderItemDto[];
  payment: PaymentDto | null;
}

export interface OrderSummaryDto {
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
  total: number;
  itemCount: number;
  images: string[];
  firstItemName: string;
}

export interface CreateOrderResponse {
  order: OrderDto;
  /** Нэхэмжлэх үүсгэж чадаагүй бол — захиалга хадгалагдсан, дахин оролдож болно */
  paymentError: string | null;
}

export interface PaymentStatusResponse {
  paymentStatus: PaymentStatus | null;
  orderStatus: OrderStatus;
  expiresAt: string | null;
}
