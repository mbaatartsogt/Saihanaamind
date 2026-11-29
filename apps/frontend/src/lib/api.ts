import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import type { ApiErrorBody } from "@volt/shared";

const baseURL = `${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api/v1`;

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20_000,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

/** Нэвтрэлт бүрэн дууссан үед дуудагдана (AuthProvider тохируулна) */
let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn;
};

/** Админ session дууссан үед (дэлгүүрийн session-оос тусдаа) */
let onAdminSessionExpired: (() => void) | null = null;
export const setAdminSessionExpiredHandler = (fn: () => void) => {
  onAdminSessionExpired = fn;
};

/** /admin/... хүсэлт → админы тусдаа session (volt_admin_* cookie) */
const isAdminUrl = (url?: string) => !!url && (url.startsWith("/admin/") || url === "/admin");

// Зэрэгцээ олон 401 ирэхэд refresh-ийг зөвхөн НЭГ удаа дуудна (session тус бүрт)
const refreshing: { store: Promise<boolean> | null; admin: Promise<boolean> | null } = { store: null, admin: null };
function refreshSession(kind: "store" | "admin"): Promise<boolean> {
  refreshing[kind] ??= api
    .post(kind === "admin" ? "/admin/auth/refresh" : "/auth/refresh", undefined, { _skipRefresh: true } as AxiosRequestConfig)
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing[kind] = null), 0);
    });
  return refreshing[kind]!;
}

declare module "axios" {
  interface AxiosRequestConfig {
    _skipRefresh?: boolean;
    _retried?: boolean;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config;
    const code = error.response?.data?.error?.code;
    const shouldRefresh =
      error.response?.status === 401 &&
      config &&
      !config._skipRefresh &&
      !config._retried &&
      (code === "TOKEN_EXPIRED" || code === "UNAUTHORIZED");

    if (shouldRefresh) {
      config._retried = true;
      const kind = isAdminUrl(config.url) ? "admin" : "store";
      const ok = await refreshSession(kind);
      if (ok) return api(config);
      (kind === "admin" ? onAdminSessionExpired : onSessionExpired)?.();
    }
    return Promise.reject(error);
  },
);

/** Алдааны мэдэгдлийг хэрэглэгчид ойлгомжтой хэлбэрээр */
export function getErrorMessage(err: unknown, fallback = "Алдаа гарлаа. Дахин оролдоно уу."): string {
  if (axios.isAxiosError<ApiErrorBody>(err)) {
    if (err.response?.data?.error?.message) return err.response.data.error.message;
    if (err.code === "ECONNABORTED") return "Сервер хариу өгөхгүй байна. Интернэт холболтоо шалгана уу.";
    if (!err.response) return "Сервертэй холбогдож чадсангүй. Интернэт холболтоо шалгана уу.";
  }
  return fallback;
}

export function getFieldErrors(err: unknown): Record<string, string[]> | undefined {
  if (axios.isAxiosError<ApiErrorBody>(err)) return err.response?.data?.error?.details;
  return undefined;
}

export function getErrorCode(err: unknown): string | undefined {
  if (axios.isAxiosError<ApiErrorBody>(err)) return err.response?.data?.error?.code;
  return undefined;
}
