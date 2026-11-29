/**
 * StorePay — "Одоо аваад, дараа нь хувааж төл" (BNPL).
 *  - Token:  POST {authUrl}/oauth/token?grant_type=password&username=<app>&password=<app>  (Basic username:password)
 *  - Лимит:  POST {baseUrl}/user/possibleAmount { mobileNumber }
 *  - Зээл:   POST {baseUrl}/merchant/loan { storeId, mobileNumber, description, amount, callbackUrl } → value = loanId
 *  - Шалгах: GET  {baseUrl}/merchant/loan/check/{loanId} → value = true (хэрэглэгч баталгаажуулсан)
 * Хэрэглэгч StorePay аппдаа хүсэлтийг баталгаажуулмагц StorePay дэлгүүрт бүтэн дүнг төлнө.
 */
import { formatMNT } from "@volt/shared";
import { env } from "../../../config/env.js";
import { fetchJson, MockLedger, ProviderError, type PaymentProvider } from "./types.js";

interface StorePayEnvelope<T> {
  status: string;
  value: T;
  msgList?: { code?: string; text?: string }[];
}

const authUrl = env.STOREPAY_AUTH_URL.replace(/\/$/, "");
const baseUrl = env.STOREPAY_BASE_URL.replace(/\/$/, "");
const mode = env.STOREPAY_MODE === "mock" ? "mock" : "live";
const mockLedger = new MockLedger();
/** Туршилтын горимын лимит */
const MOCK_LIMIT = 3_000_000;

let token: { value: string; expiresAt: number } | null = null;
let pendingToken: Promise<string> | null = null;

async function getToken(): Promise<string> {
  if (token && Date.now() < token.expiresAt) return token.value;
  pendingToken ??= (async () => {
    try {
      const params = new URLSearchParams({
        grant_type: "password",
        username: env.STOREPAY_APP_USERNAME ?? "",
        password: env.STOREPAY_APP_PASSWORD ?? "",
      });
      const basic = Buffer.from(`${env.STOREPAY_USERNAME}:${env.STOREPAY_PASSWORD}`).toString("base64");
      const { body } = await fetchJson<{ access_token?: string; expires_in?: number }>(
        `${authUrl}/oauth/token?${params}`,
        { method: "POST", headers: { Authorization: `Basic ${basic}` } },
        "StorePay auth",
      );
      if (!body?.access_token) throw new ProviderError("StorePay auth: no access_token", undefined, body);
      token = { value: body.access_token, expiresAt: Date.now() + Math.max(60, (body.expires_in ?? 300) - 30) * 1000 };
      return token.value;
    } finally {
      pendingToken = null;
    }
  })();
  return pendingToken;
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const doCall = async () =>
    fetchJson<StorePayEnvelope<T>>(
      `${baseUrl}${path}`,
      {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await getToken()}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      `StorePay ${path}`,
    );
  let res;
  try {
    res = await doCall();
  } catch (err) {
    // Token хүчингүй болсон байж болно — нэг удаа шинэчилж дахин оролдоно
    if (err instanceof ProviderError && /HTTP 401/.test(err.message)) {
      token = null;
      res = await doCall();
    } else {
      throw err;
    }
  }
  if (res.body?.status !== "Success") {
    const text = res.body?.msgList?.[0]?.text;
    throw new ProviderError(`StorePay ${path}: ${text ?? res.body?.status}`, text, res.body);
  }
  return res.body.value;
}

export const storepayProvider: PaymentProvider = {
  method: "STOREPAY",
  mode,
  ttlMinutes: env.STOREPAY_TTL_MINUTES,

  async create(p) {
    const phone = p.phone.replace(/\D/g, "").slice(-8);

    // Лимит хүрэлцэх эсэхийг урьдчилан шалгаж, ойлгомжтой мессеж өгнө
    const limit = mode === "mock" ? MOCK_LIMIT : Number(await call<number>("POST", "/user/possibleAmount", { mobileNumber: phone }));
    if (!Number.isFinite(limit) || limit < p.amount) {
      throw new ProviderError(
        `StorePay limit ${limit} < ${p.amount}`,
        limit > 0
          ? `${phone} дугаарын StorePay лимит ${formatMNT(limit)} байна. Өөр төлбөрийн хэрэгсэл сонгоно уу.`
          : `${phone} дугаар StorePay-д бүртгэлгүй эсвэл лимитгүй байна. StorePay апп-аа шалгана уу.`,
      );
    }

    if (mode === "mock") return { invoiceId: `mock-${p.attemptRef}`, providerData: { phone } };

    const loanId = await call<number | string>("POST", "/merchant/loan", {
      storeId: env.STOREPAY_STORE_ID,
      mobileNumber: phone,
      description: p.description,
      amount: p.amount.toFixed(2),
      callbackUrl: p.callbackUrl,
    });
    return { invoiceId: String(loanId), providerData: { phone } };
  },

  async check(inv) {
    if (mode === "mock") return mockLedger.check(inv.invoiceId);
    const confirmed = await call<boolean>("GET", `/merchant/loan/check/${encodeURIComponent(inv.invoiceId)}`);
    // Баталгаажсан зээлийг StorePay бүтэн дүнгээр төлдөг
    return confirmed === true
      ? { paid: true, paidAmount: inv.amount, paymentRef: inv.invoiceId, raw: { confirmed } }
      : { paid: false, paidAmount: 0, raw: { confirmed } };
  },

  async cancel(inv) {
    if (mode === "mock") mockLedger.cancel(inv.invoiceId);
  },

  simulate: mode === "mock" ? (inv, amount) => mockLedger.pay(inv.invoiceId, amount ?? inv.amount) : undefined,
};
