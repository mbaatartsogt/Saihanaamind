/**
 * QPay Merchant API v2 client.
 *  - Token-ыг хугацаа дуустал cache-лэнэ, дуусахаас өмнө refresh_token-оор шинэчилнэ
 *  - Зэрэгцээ хүсэлтүүд нэг token хүсэлтийг хуваалцана (single-flight)
 *  - 401 ирвэл token-ыг хаяж нэг удаа дахин оролдоно
 *  - QPAY_MODE=mock үед QPay-д холбогдохгүй дотоод загвар ашиглана
 */
import QRCode from "qrcode";
import { randomUUID } from "node:crypto";
import { env, qpayBaseUrl } from "../../config/env.js";
import { logger } from "../../lib/logger.js";

export interface QPayUrl {
  name: string;
  description: string;
  logo: string | null;
  link: string;
}

export interface QPayInvoice {
  invoice_id: string;
  qr_text: string;
  qr_image?: string | null;
  qPay_shortUrl?: string | null;
  urls?: QPayUrl[];
}

export interface QPayPaymentRow {
  payment_id: string;
  payment_status: string;
  payment_amount: string | number;
  payment_currency?: string;
  payment_date?: string;
}

export interface QPayCheckResult {
  count: number;
  paid_amount: string | number;
  rows: QPayPaymentRow[];
}

export interface CreateInvoiceInput {
  senderInvoiceNo: string;
  receiverCode: string;
  description: string;
  amount: number;
  callbackUrl: string;
}

export interface QPayGateway {
  readonly mode: "mock" | "sandbox" | "production";
  createInvoice(input: CreateInvoiceInput): Promise<QPayInvoice>;
  checkPayment(invoiceId: string): Promise<QPayCheckResult>;
  cancelInvoice(invoiceId: string): Promise<void>;
}

export class QPayError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "QPayError";
  }
}

// ───────────── Жинхэнэ client ─────────────

interface TokenState {
  accessToken: string;
  accessExpiresAt: number;
  refreshToken: string;
  refreshExpiresAt: number;
}

const TIMEOUT_MS = 15_000;
/** Хугацаа дуусахаас 60 секундын өмнө шинэчилнэ */
const SKEW_MS = 60_000;

class QPayHttpClient implements QPayGateway {
  private token: TokenState | null = null;
  private pending: Promise<string> | null = null;

  constructor(
    readonly mode: "sandbox" | "production",
    private readonly baseUrl: string,
    private readonly username: string,
    private readonly password: string,
  ) {}

  private async authRequest(path: string, authorization: string): Promise<TokenState> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new QPayError(res.status, String(body.error ?? body.error_code ?? "AUTH_FAILED"), String(body.message ?? "QPay нэвтрэлт амжилтгүй"));
    }
    const now = Date.now();
    // expires_in нь секундээр илэрхийлсэн хугацаа. Зарим хувилбарт unix timestamp ирдэг тул хоёуланг таньна.
    const toMs = (v: unknown, fallbackSec: number) => {
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0) return now + fallbackSec * 1000;
      return n > 1_000_000_000 ? n * 1000 : now + n * 1000;
    };
    return {
      accessToken: String(body.access_token),
      accessExpiresAt: toMs(body.expires_in, 600),
      refreshToken: String(body.refresh_token ?? ""),
      refreshExpiresAt: toMs(body.refresh_expires_in, 1800),
    };
  }

  private async getToken(): Promise<string> {
    const now = Date.now();
    if (this.token && this.token.accessExpiresAt - SKEW_MS > now) return this.token.accessToken;

    this.pending ??= (async () => {
      try {
        if (this.token?.refreshToken && this.token.refreshExpiresAt - SKEW_MS > Date.now()) {
          try {
            this.token = await this.authRequest("/v2/auth/refresh", `Bearer ${this.token.refreshToken}`);
            return this.token.accessToken;
          } catch (err) {
            logger.warn({ err }, "QPay token refresh амжилтгүй — дахин нэвтэрнэ");
          }
        }
        const basic = Buffer.from(`${this.username}:${this.password}`).toString("base64");
        this.token = await this.authRequest("/v2/auth/token", `Basic ${basic}`);
        return this.token.accessToken;
      } finally {
        this.pending = null;
      }
    })();
    return this.pending;
  }

  private async request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
    const token = await this.getToken();
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (res.status === 401 && retry) {
      this.token = null;
      return this.request<T>(method, path, body, false);
    }

    const text = await res.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!res.ok) {
      throw new QPayError(res.status, String(data.error ?? data.error_code ?? `HTTP_${res.status}`), String(data.message ?? "QPay алдаа"));
    }
    return data as T;
  }

  createInvoice(input: CreateInvoiceInput) {
    return this.request<QPayInvoice>("POST", "/v2/invoice", {
      invoice_code: env.QPAY_INVOICE_CODE,
      sender_invoice_no: input.senderInvoiceNo,
      invoice_receiver_code: input.receiverCode,
      invoice_description: input.description,
      amount: input.amount,
      callback_url: input.callbackUrl,
    });
  }

  checkPayment(invoiceId: string) {
    return this.request<QPayCheckResult>("POST", "/v2/payment/check", {
      object_type: "INVOICE",
      object_id: invoiceId,
      offset: { page_number: 1, page_limit: 100 },
    });
  }

  async cancelInvoice(invoiceId: string) {
    await this.request<unknown>("DELETE", `/v2/invoice/${encodeURIComponent(invoiceId)}`);
  }
}

// ───────────── Mock (туршилтын) client ─────────────

interface MockInvoice {
  amount: number;
  paidAmount: number | null;
  paymentId: string | null;
  cancelled: boolean;
}

const MOCK_BANKS: [string, string, string][] = [
  ["Khan bank", "Хаан банк", "khanbank"],
  ["Golomt bank", "Голомт банк", "golomtbank"],
  ["TDB online", "Худалдаа хөгжлийн банк", "tdbbank"],
  ["Xac bank", "Хас банк", "xacbank"],
  ["State bank", "Төрийн банк", "statebank"],
  ["Most money", "МОСТ мони", "most"],
  ["qPay wallet", "qPay хэтэвч", "qpaywallet"],
  ["Social Pay", "Голомт Social Pay", "socialpay-payment"],
];

export class QPayMockClient implements QPayGateway {
  readonly mode = "mock" as const;
  private invoices = new Map<string, MockInvoice>();

  async createInvoice(input: CreateInvoiceInput): Promise<QPayInvoice> {
    const id = `mock-${randomUUID()}`;
    this.invoices.set(id, { amount: input.amount, paidAmount: null, paymentId: null, cancelled: false });
    const qrText = `MOCKQPAY|${id}|${input.amount}|${input.senderInvoiceNo}`;
    const dataUrl = await QRCode.toDataURL(qrText, { margin: 1, width: 360, errorCorrectionLevel: "M" });
    return {
      invoice_id: id,
      qr_text: qrText,
      qr_image: dataUrl.replace(/^data:image\/png;base64,/, ""),
      qPay_shortUrl: null,
      urls: MOCK_BANKS.map(([name, description, scheme]) => ({
        name,
        description,
        logo: null,
        link: `${scheme}://q?qPay_QRcode=${encodeURIComponent(qrText)}`,
      })),
    };
  }

  async checkPayment(invoiceId: string): Promise<QPayCheckResult> {
    const inv = this.invoices.get(invoiceId);
    if (!inv || inv.paidAmount === null) return { count: 0, paid_amount: 0, rows: [] };
    return {
      count: 1,
      paid_amount: inv.paidAmount,
      rows: [
        {
          payment_id: inv.paymentId!,
          payment_status: "PAID",
          payment_amount: inv.paidAmount.toFixed(2),
          payment_currency: "MNT",
        },
      ],
    };
  }

  async cancelInvoice(invoiceId: string) {
    const inv = this.invoices.get(invoiceId);
    if (!inv) throw new QPayError(404, "INVOICE_NOTFOUND", "Invoice not found");
    if (inv.paidAmount !== null) throw new QPayError(400, "INVOICE_PAID", "Invoice already paid");
    inv.cancelled = true;
  }

  /** Туршилтад: хэрэглэгч банкны аппаар төлсөн мэт болгоно. amount өгвөл дутуу төлөлт дуурайна. */
  simulatePayment(invoiceId: string, amount?: number) {
    const inv = this.invoices.get(invoiceId);
    if (!inv) throw new QPayError(404, "INVOICE_NOTFOUND", "Нэхэмжлэх олдсонгүй (сервер дахин асаасан бол шинэ QR үүсгэнэ үү)");
    if (inv.cancelled) throw new QPayError(400, "INVOICE_CANCELED", "Нэхэмжлэх цуцлагдсан");
    inv.paidAmount = amount ?? inv.amount;
    inv.paymentId ??= `mockpay-${randomUUID().slice(0, 8)}`;
  }
}

export const qpay: QPayGateway =
  env.QPAY_MODE === "mock"
    ? new QPayMockClient()
    : new QPayHttpClient(env.QPAY_MODE, qpayBaseUrl, env.QPAY_USERNAME!, env.QPAY_PASSWORD!);
