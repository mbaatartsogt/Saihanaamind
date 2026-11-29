/**
 * MonPay — салбарын QR төлбөр (HTTP Basic: username:accountId).
 *  - QR үүсгэх: POST {endpoint}/rest/branch/qrpurchase/generate  { amount, string, generateUuid, callbackUrl }
 *  - Шалгах:    GET  {endpoint}/rest/branch/qrpurchase/check?uuid=...
 */
import QRCode from "qrcode";
import { env } from "../../../config/env.js";
import { fetchJson, MockLedger, ProviderError, type PaymentProvider } from "./types.js";

interface MonPayGenerateResponse {
  code: number;
  info?: string;
  result?: { qrcode: string; uuid: string };
}

interface MonPayCheckResponse {
  code: number;
  info?: string;
  result?: {
    uuid?: string;
    usedAt?: number | null;
    transactionId?: string | null;
    amount?: number;
  } | null;
}

const base = env.MONPAY_ENDPOINT.replace(/\/$/, "");
const auth = () => "Basic " + Buffer.from(`${env.MONPAY_USERNAME}:${env.MONPAY_ACCOUNT_ID}`).toString("base64");
const mockLedger = new MockLedger();
const mode = env.MONPAY_MODE === "mock" ? "mock" : "live";

/** MonPay-ийн qrcode нь зураг (base64 PNG) эсвэл QR-ын текст байж болно */
async function toQr(qrcode: string): Promise<{ qrText: string | null; qrImage: string }> {
  const stripped = qrcode.replace(/^data:image\/\w+;base64,/, "");
  if (stripped.startsWith("iVBOR")) return { qrText: null, qrImage: stripped };
  const dataUrl = await QRCode.toDataURL(qrcode, { margin: 1, width: 360, errorCorrectionLevel: "M" });
  return { qrText: qrcode, qrImage: dataUrl.replace(/^data:image\/png;base64,/, "") };
}

export const monpayProvider: PaymentProvider = {
  method: "MONPAY",
  mode,
  ttlMinutes: env.PAYMENT_TTL_MINUTES,

  async create(p) {
    if (mode === "mock") {
      const uuid = `mock-${p.attemptRef}`;
      return { invoiceId: uuid, ...(await toQr(`MOCKMONPAY|${uuid}|${p.amount}`)) };
    }
    const { body } = await fetchJson<MonPayGenerateResponse>(
      `${base}/rest/branch/qrpurchase/generate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: auth() },
        body: JSON.stringify({ amount: p.amount, string: env.MONPAY_USERNAME, generateUuid: true, callbackUrl: p.callbackUrl }),
      },
      "MonPay generate",
    );
    if (!body?.result?.uuid || !body.result.qrcode) throw new ProviderError(`MonPay generate: ${body?.info ?? "no result"}`, undefined, body);
    return { invoiceId: body.result.uuid, ...(await toQr(body.result.qrcode)) };
  },

  async check(inv) {
    if (mode === "mock") return mockLedger.check(inv.invoiceId);
    const { body } = await fetchJson<MonPayCheckResponse>(
      `${base}/rest/branch/qrpurchase/check?uuid=${encodeURIComponent(inv.invoiceId)}`,
      { method: "GET", headers: { Authorization: auth() } },
      "MonPay check",
    );
    // QR ашиглагдсан (гүйлгээний дугаартай) бол төлөгдсөн
    const r = body?.result;
    const paid = !!r && !!r.transactionId && !!r.usedAt;
    return {
      paid,
      paidAmount: paid ? Math.round(Number(r!.amount ?? 0)) : 0,
      paymentRef: paid ? String(r!.transactionId) : undefined,
      raw: body,
    };
  },

  async cancel(inv) {
    if (mode === "mock") mockLedger.cancel(inv.invoiceId);
  },

  simulate: mode === "mock" ? (inv, amount) => mockLedger.pay(inv.invoiceId, amount ?? inv.amount) : undefined,
};
