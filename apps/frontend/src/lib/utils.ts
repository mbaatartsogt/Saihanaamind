import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const STORE_NAME = import.meta.env.VITE_STORE_NAME || "SaihanaaMind";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

/** API-ээс ирсэн "/uploads/..." замыг API өөр domain дээр бол бүтэн URL болгоно */
export function assetUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (/^https?:\/\//.test(url) || url.startsWith("data:")) return url;
  return `${API_ORIGIN}${url}`;
}

/** "2 сэтгэгдэл" гэх мэт тоо + нэр */
export const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}`;
