import type { ApiErrorBody } from "@volt/shared";
import { API_URL } from "./config";
import { secure } from "./storage";

/**
 * API client.
 * Апп нь cookie биш Bearer token ашиглана (`X-Client: mobile`):
 *  - access token санах ойд, refresh token төхөөрөмжийн нууц санд (Keychain/Keystore)
 *  - 401 TOKEN_EXPIRED ирвэл refresh-ийг НЭГ удаа дуудаж (зэрэгцээ хүсэлтүүд хүлээнэ), дахин оролдоно
 */

const ACCESS_KEY = "sm.access";
const REFRESH_KEY = "sm.refresh";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

let tokens: Tokens | null = null;
let onSessionExpired: (() => void) | null = null;

export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn;
};

export async function loadTokens(): Promise<Tokens | null> {
  const [accessToken, refreshToken] = await Promise.all([secure.get(ACCESS_KEY), secure.get(REFRESH_KEY)]);
  tokens = accessToken && refreshToken ? { accessToken, refreshToken } : null;
  return tokens;
}

export async function saveTokens(next: Tokens | null) {
  tokens = next;
  if (next) {
    await Promise.all([secure.set(ACCESS_KEY, next.accessToken), secure.set(REFRESH_KEY, next.refreshToken)]);
  } else {
    await Promise.all([secure.remove(ACCESS_KEY), secure.remove(REFRESH_KEY)]);
  }
}

export const hasSession = () => tokens !== null;
export const currentRefreshToken = () => tokens?.refreshToken;

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: Record<string, string[]>;
  constructor(status: number, message: string, code?: string, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Query = Record<string, string | number | boolean | string[] | null | undefined>;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
  /** refresh хийхгүй (auth endpoint-ууд) */
  skipRefresh?: boolean;
}

function buildUrl(path: string, query?: Query) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v === undefined || v === null || v === "") continue;
    qs.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  const s = qs.toString();
  return `${API_URL}${path}${s ? `?${s}` : ""}`;
}

async function rawRequest<T>(path: string, opts: RequestOptions): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json", "X-Client": "mobile" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (tokens) headers.Authorization = `Bearer ${tokens.accessToken}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  opts.signal?.addEventListener("abort", () => controller.abort());

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
      credentials: "omit",
    });
  } catch (err) {
    if (opts.signal?.aborted) throw err;
    const base = controller.signal.aborted ? "Сервер хариу өгөхгүй байна. Интернэт холболтоо шалгана уу." : "Сервертэй холбогдож чадсангүй. Интернэт холболтоо шалгана уу.";
    // Хөгжүүлэлтэд аль хаяг руу хандаж байгааг харуулна (буруу EXPO_PUBLIC_API_URL, backend асаагүй г.м.)
    throw new ApiError(0, __DEV__ ? `${base}\n(${API_URL} — backend ажиллаж байгаа эсэх, apps/mobile/.env-ийн EXPO_PUBLIC_API_URL-ийг шалгана уу)` : base, "NETWORK");
  } finally {
    clearTimeout(timeout);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : undefined;
  if (!res.ok) {
    const e = (data as ApiErrorBody | undefined)?.error;
    throw new ApiError(res.status, e?.message ?? "Алдаа гарлаа. Дахин оролдоно уу.", e?.code, e?.details);
  }
  return data as T;
}

// Зэрэгцээ олон 401 ирэхэд refresh-ийг ганц удаа
let refreshing: Promise<boolean> | null = null;
function refreshSession(): Promise<boolean> {
  if (!tokens) return Promise.resolve(false);
  refreshing ??= rawRequest<{ tokens: Tokens | null }>("/auth/refresh", {
    method: "POST",
    body: { refreshToken: tokens.refreshToken },
    skipRefresh: true,
  })
    .then(async (r) => {
      if (r.tokens) await saveTokens(r.tokens);
      return true;
    })
    .catch(async (err) => {
      // Сүлжээний алдаа бол session-ыг устгахгүй
      if (err instanceof ApiError && err.status === 401) await saveTokens(null);
      return false;
    })
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, opts);
  } catch (err) {
    if (
      err instanceof ApiError &&
      err.status === 401 &&
      !opts.skipRefresh &&
      tokens &&
      (err.code === "TOKEN_EXPIRED" || err.code === "UNAUTHORIZED")
    ) {
      const ok = await refreshSession();
      if (ok) return rawRequest<T>(path, opts);
      onSessionExpired?.();
    }
    throw err;
  }
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown, opts: Omit<RequestOptions, "method" | "body"> = {}) =>
    request<T>(path, { ...opts, method: "POST", body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: body ?? {} }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

export function getErrorMessage(err: unknown, fallback = "Алдаа гарлаа. Дахин оролдоно уу."): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const getErrorCode = (err: unknown) => (err instanceof ApiError ? err.code : undefined);
export const getFieldErrors = (err: unknown) => (err instanceof ApiError ? err.details : undefined);
