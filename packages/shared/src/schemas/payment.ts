import { z } from "zod";
import { phoneSchema } from "./common.js";

/** Монголд түгээмэл төлбөрийн хэрэгслүүд */
export const PAYMENT_METHODS = ["QPAY", "SOCIALPAY", "CARD", "MONPAY", "STOREPAY", "BANK_TRANSFER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/**
 * Төлөх арга:
 *  - qr       — QR код уншуулах / банкны аппын товч (QPay, MonPay)
 *  - redirect — төлбөрийн системийн хуудас руу шилжинэ (Голомт карт, SocialPay)
 *  - app      — хэрэглэгч өөрийн аппдаа баталгаажуулна (StorePay)
 *  - bank     — дансаар шилжүүлж, админ гараар баталгаажуулна
 */
export type PaymentKind = "qr" | "redirect" | "app" | "bank";

export const PAYMENT_METHOD_INFO: Record<PaymentMethod, { label: string; description: string; kind: PaymentKind; action: string }> = {
  QPAY: { label: "QPay", description: "Бүх банкны апп, QR кодоор", kind: "qr", action: "QPay-ээр төлөх" },
  SOCIALPAY: { label: "SocialPay", description: "Голомт банкны SocialPay аппаар", kind: "redirect", action: "SocialPay-ээр төлөх" },
  CARD: { label: "Банкны карт", description: "Visa, Mastercard, UnionPay — Голомт банкаар", kind: "redirect", action: "Картаар төлөх" },
  MONPAY: { label: "MonPay", description: "MonPay аппаар QR уншуулж", kind: "qr", action: "MonPay-ээр төлөх" },
  STOREPAY: { label: "StorePay", description: "Одоо аваад 4 хувааж төлөх, хүүгүй", kind: "app", action: "StorePay-ээр хувааж төлөх" },
  BANK_TRANSFER: {
    label: "Дансаар шилжүүлэх",
    description: "Банкны данс руу шилжүүлж, бид шалгаж баталгаажуулна",
    kind: "bank",
    action: "Дансаар шилжүүлэх",
  },
};

export const paymentMethodSchema = z.enum(PAYMENT_METHODS, { error: "Төлбөрийн хэрэгсэл сонгоно уу" });

/** StorePay-д бүртгэлтэй утас (бусад хэрэгсэлд шаардлагагүй) */
export const paymentPhoneSchema = phoneSchema.optional();

export const changePaymentMethodSchema = z.object({
  method: paymentMethodSchema,
  paymentPhone: paymentPhoneSchema,
});
export type ChangePaymentMethodInput = z.input<typeof changePaymentMethodSchema>;

export interface PaymentMethodOption {
  method: PaymentMethod;
  label: string;
  description: string;
  kind: PaymentKind;
  action: string;
  /** Туршилтын горимд (жинхэнэ мөнгө шилжихгүй) */
  mock: boolean;
}

export interface PaymentMethodsResponse {
  methods: PaymentMethodOption[];
}

export interface BankTransferInfo {
  bankName: string;
  accountNumber: string;
  accountName: string;
  /** Гүйлгээний утга — захиалгын дугаар */
  reference: string;
}
