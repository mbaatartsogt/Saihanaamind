import type { BankLink, PaymentMethod } from "@volt/shared";

export class ProviderError extends Error {
  constructor(
    message: string,
    /** Хэрэглэгчид шууд харуулж болох мессеж (жишээ нь StorePay-ийн лимит хүрэлцэхгүй) */
    public readonly userMessage?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export interface CreateInvoiceParams {
  /** Төлбөрийн оролдлого бүрийн давтагдашгүй дугаар (Голомтын transactionId гэх мэт) */
  attemptRef: string;
  orderNumber: string;
  amount: number;
  description: string;
  /** Хүргэлтийн / StorePay-ийн утас */
  phone: string;
  /** Сервер рүү ирэх (гарын үсэгтэй) callback */
  callbackUrl: string;
  /** Хэрэглэгчийн браузер төлбөрийн хуудаснаас буцаж ирэх (гарын үсэгтэй) хаяг */
  returnUrl: string;
}

export interface CreatedInvoice {
  invoiceId: string;
  qrText?: string | null;
  qrImage?: string | null;
  shortUrl?: string | null;
  deeplinks?: BankLink[];
  redirectUrl?: string | null;
  providerData?: Record<string, unknown> | null;
}

export interface StoredInvoice {
  invoiceId: string;
  amount: number;
  providerData: unknown;
}

export interface CheckResult {
  paid: boolean;
  /** Төлбөрийн системийн мэдээлж буй төлсөн дүн */
  paidAmount: number;
  /** Төлбөрийн системийн гүйлгээний дугаар (давхар бүртгэлээс хамгаалахад) */
  paymentRef?: string;
  raw?: unknown;
}

export interface PaymentProvider {
  readonly method: PaymentMethod;
  /** mock — туршилтын, жинхэнэ мөнгө шилжихгүй */
  readonly mode: "mock" | "live";
  /** Нэхэмжлэхийн хүчинтэй хугацаа (минут) */
  readonly ttlMinutes: number;
  create(params: CreateInvoiceParams): Promise<CreatedInvoice>;
  /** Төлбөрийн системээс шалгах. Callback-д ХЭЗЭЭ Ч итгэхгүй — үргэлж үүгээр баталгаажуулна. */
  check(invoice: StoredInvoice): Promise<CheckResult>;
  /** Хүлээгдэж буй нэхэмжлэхийг цуцлах (боломжтой бол) */
  cancel?(invoice: StoredInvoice): Promise<void>;
  /** Зөвхөн mock: хэрэглэгч төлсөн мэт болгох. amount өгвөл дутуу төлөлт дуурайна. */
  simulate?(invoice: StoredInvoice, amount?: number): void;
}

/** Mock горимын нэхэмжлэхүүд (санах ойд — сервер дахин асахад арилна) */
export class MockLedger {
  private paid = new Map<string, { amount: number; ref: string }>();
  private cancelled = new Set<string>();

  check(invoiceId: string): CheckResult {
    const p = this.paid.get(invoiceId);
    return p ? { paid: true, paidAmount: p.amount, paymentRef: p.ref } : { paid: false, paidAmount: 0 };
  }

  cancel(invoiceId: string) {
    if (this.paid.has(invoiceId)) throw new ProviderError("Mock invoice already paid");
    this.cancelled.add(invoiceId);
  }

  pay(invoiceId: string, amount: number) {
    if (this.cancelled.has(invoiceId)) throw new ProviderError("Mock invoice cancelled", "Нэхэмжлэх цуцлагдсан байна");
    const prev = this.paid.get(invoiceId);
    this.paid.set(invoiceId, { amount, ref: prev?.ref ?? `mock-${invoiceId.slice(-8)}-${Date.now().toString(36)}` });
  }
}

/** fetch + timeout + JSON. Алдаа бол ProviderError. */
export async function fetchJson<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number },
  label: string,
): Promise<{ status: number; body: T }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 15_000);
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: ctrl.signal });
  } catch (err) {
    throw new ProviderError(`${label}: network error — ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    throw new ProviderError(`${label}: non-JSON response (HTTP ${res.status})`, undefined, text.slice(0, 500));
  }
  if (!res.ok) throw new ProviderError(`${label}: HTTP ${res.status}`, undefined, body);
  return { status: res.status, body: body as T };
}
