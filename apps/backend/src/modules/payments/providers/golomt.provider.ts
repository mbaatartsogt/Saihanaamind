/**
 * Голомт банкны e-commerce: банкны карт болон SocialPay.
 * Баримт бичиг: https://dev.golomtbank.com:7443/docs/ecommerce_intro_en
 *
 *  - Нэхэмжлэх:  POST {endpoint}/api/invoice   checksum = HMAC-SHA256(secret, transactionId + amount + returnType + callback)
 *  - Шалгах:     POST {endpoint}/api/inquiry   checksum = HMAC-SHA256(secret, transactionId + transactionId)
 *                хариу: errorCode "000" — амжилттай; checksum = HMAC(transactionId + errorCode + amount [+ token])
 *  - Хэрэглэгчийг: {endpoint}/payment/mn/{invoice} (карт) эсвэл {endpoint}/socialpay/mn/{invoice} руу шилжүүлнэ
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import type { PaymentMethod } from "@volt/shared";
import { env } from "../../../config/env.js";
import { logger } from "../../../lib/logger.js";
import { fetchJson, MockLedger, ProviderError, type PaymentProvider } from "./types.js";

interface GolomtInvoiceResponse {
  invoice: string;
  checksum?: string;
  transactionId?: string;
  socialDeeplink?: string;
  message?: string;
}

interface GolomtInquiryResponse {
  status?: string;
  amount?: string;
  errorCode?: string;
  errorDesc?: string;
  checksum?: string;
  transactionId?: string;
  token?: string;
  cardNumber?: string;
}

const hmac = (data: string) => createHmac("sha256", env.GOLOMT_SECRET ?? "").update(data).digest("hex");

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a.toLowerCase());
  const y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}

const base = env.GOLOMT_ENDPOINT.replace(/\/$/, "");
const mockLedger = new MockLedger();

async function post<T>(path: string, body: unknown, label: string) {
  return (
    await fetchJson<T>(
      `${base}${path}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.GOLOMT_BEARER_TOKEN}` },
        body: JSON.stringify(body),
      },
      label,
    )
  ).body;
}

function golomtProvider(method: Extract<PaymentMethod, "CARD" | "SOCIALPAY">): PaymentProvider {
  const page = method === "CARD" ? "payment" : "socialpay";
  const mode = env.GOLOMT_MODE === "mock" ? "mock" : "live";

  return {
    method,
    mode,
    ttlMinutes: env.PAYMENT_TTL_MINUTES,

    async create(p) {
      // transactionId — манай талын давтагдашгүй дугаар (оролдлого бүрт шинэ)
      const transactionId = p.attemptRef;

      if (mode === "mock") {
        // Банкны хуудасгүй — төлбөрийн цонхонд "Туршилтаар төлөх" товч гарна
        const deeplinks =
          method === "SOCIALPAY"
            ? [{ name: "SocialPay", description: "SocialPay апп", logo: null, link: `socialpay-payment://key=MOCK-${transactionId}` }]
            : [];
        const qrImage =
          method === "SOCIALPAY"
            ? (await QRCode.toDataURL(`MOCKSOCIALPAY|${transactionId}|${p.amount}`, { margin: 1, width: 320 })).replace(/^data:image\/png;base64,/, "")
            : null;
        return { invoiceId: transactionId, redirectUrl: null, deeplinks, qrImage, providerData: { invoice: `mock-${transactionId}` } };
      }

      const amount = p.amount.toFixed(2);
      const returnType = "GET";
      const body = {
        amount,
        callback: p.returnUrl,
        checksum: hmac(transactionId + amount + returnType + p.returnUrl),
        genToken: "N",
        returnType,
        transactionId,
        socialDeeplink: method === "SOCIALPAY" ? "Y" : "N",
      };
      const res = await post<GolomtInvoiceResponse>("/api/invoice", body, `Golomt ${method} invoice`);
      if (!res?.invoice) throw new ProviderError("Golomt invoice: no invoice in response", undefined, res);

      // Хариуны checksum = HMAC(invoice + transactionId)
      if (res.checksum && !safeEqualHex(res.checksum, hmac(res.invoice + transactionId))) {
        throw new ProviderError("Golomt invoice: response checksum mismatch", undefined, res);
      }

      return {
        invoiceId: transactionId,
        redirectUrl: `${base}/${page}/mn/${encodeURIComponent(res.invoice)}`,
        deeplinks: res.socialDeeplink
          ? [{ name: "SocialPay", description: "SocialPay апп", logo: null, link: res.socialDeeplink }]
          : [],
        providerData: { invoice: res.invoice },
      };
    },

    async check(inv) {
      if (mode === "mock") return mockLedger.check(inv.invoiceId);

      const transactionId = inv.invoiceId;
      const res = await post<GolomtInquiryResponse>(
        "/api/inquiry",
        { checksum: hmac(transactionId + transactionId), transactionId },
        `Golomt ${method} inquiry`,
      );
      const errorCode = res?.errorCode ?? "";
      const amountStr = res?.amount ?? "0";

      // Хариуны бүрэн бүтэн байдлыг шалгана — таарахгүй бол төлөгдөөгүй гэж үзнэ
      if (res?.checksum) {
        const expected = hmac(transactionId + errorCode + amountStr + (res.token ?? ""));
        if (!safeEqualHex(res.checksum, expected)) {
          logger.warn({ transactionId }, "Golomt inquiry checksum таарсангүй");
          return { paid: false, paidAmount: 0, raw: { ...res, checksumValid: false } };
        }
      }

      const paid = errorCode === "000";
      return {
        paid,
        paidAmount: paid ? Math.round(Number.parseFloat(amountStr) || 0) : 0,
        paymentRef: paid ? transactionId : undefined,
        raw: { ...res, token: undefined },
      };
    },

    // Голомт нэхэмжлэх цуцлах API-гүй — хугацаа дуусахад өөрөө хүчингүй болно
    async cancel(inv) {
      if (mode === "mock") mockLedger.cancel(inv.invoiceId);
    },

    simulate: mode === "mock" ? (inv, amount) => mockLedger.pay(inv.invoiceId, amount ?? inv.amount) : undefined,
  };
}

export const cardProvider = golomtProvider("CARD");
export const socialPayProvider = golomtProvider("SOCIALPAY");
