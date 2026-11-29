/**
 * Backend-ийн хаяг — .env дахь EXPO_PUBLIC_API_URL (build хийх үед суулгагдана).
 * "same-origin" бол аппын вэб хувилбарыг backend өөрөө үйлчилж байна (/app) — харьцангуй замаар хандана.
 */
const RAW_API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";
export const API_ORIGIN = RAW_API_URL === "same-origin" ? "" : RAW_API_URL.replace(/\/$/, "");
export const API_URL = `${API_ORIGIN}/api/v1`;

export const STORE_NAME = "SaihanaaMind";

/** Серверийн харьцангуй зургийн замыг (/uploads/...) бүтэн хаяг болгоно */
export function assetUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (/^(https?:|data:)/.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}
