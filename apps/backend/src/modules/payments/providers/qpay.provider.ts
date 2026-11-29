import { env } from "../../../config/env.js";
import { qpay, QPayMockClient } from "../qpay.client.js";
import type { PaymentProvider } from "./types.js";

/** QPay v2 — бүх банкны апп, QR. Одоогийн qpay.client-ийг (token cache, retry) ашиглана. */
export const qpayProvider: PaymentProvider = {
  method: "QPAY",
  mode: qpay.mode === "mock" ? "mock" : "live",
  ttlMinutes: env.PAYMENT_TTL_MINUTES,

  async create(p) {
    const inv = await qpay.createInvoice({
      senderInvoiceNo: p.orderNumber,
      receiverCode: p.phone,
      description: p.description,
      amount: p.amount,
      callbackUrl: p.callbackUrl,
    });
    return {
      invoiceId: inv.invoice_id,
      qrText: inv.qr_text,
      qrImage: inv.qr_image ?? null,
      shortUrl: inv.qPay_shortUrl ?? null,
      deeplinks: inv.urls ?? [],
    };
  },

  async check(inv) {
    const result = await qpay.checkPayment(inv.invoiceId);
    const rows = result.rows.filter((r) => r.payment_status === "PAID");
    if (rows.length === 0) return { paid: false, paidAmount: 0, raw: result };
    const sum = rows.reduce((s, r) => s + Number(r.payment_amount || 0), 0);
    return {
      paid: true,
      paidAmount: Math.round(Math.max(sum, Number(result.paid_amount || 0))),
      paymentRef: rows[0]!.payment_id,
      raw: result,
    };
  },

  async cancel(inv) {
    await qpay.cancelInvoice(inv.invoiceId);
  },

  simulate:
    qpay instanceof QPayMockClient
      ? (inv, amount) => (qpay as QPayMockClient).simulatePayment(inv.invoiceId, amount)
      : undefined,
};
