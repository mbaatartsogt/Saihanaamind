/**
 * Төгрөгийг "₮1,250,000" хэлбэрээр форматлана.
 * Бүх дүн бүхэл төгрөгөөр (Int) хадгалагдана.
 */
export function formatMNT(amount: number | null | undefined): string {
  const value = Math.round(Number(amount ?? 0));
  const sign = value < 0 ? "-" : "";
  const digits = Math.abs(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}₮${digits}`;
}

/** Хямдралын хувь: 1,500,000 → 1,200,000 = 20 */
export function discountPercent(price: number, salePrice: number | null | undefined): number {
  if (!salePrice || salePrice >= price || price <= 0) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

/** Утасны дугаарыг 8 оронтой хэлбэрт оруулна: "+976 9911-2233" → "99112233" */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("976") ? digits.slice(3) : digits;
}

/** "99112233" → "9911-2233" */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const p = normalizePhone(phone);
  return p.length === 8 ? `${p.slice(0, 4)}-${p.slice(4)}` : p;
}

/** Монгол огноо: 2026.11.22 14:05 */
export function formatDateTime(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(date: string | Date): string {
  return formatDateTime(date).slice(0, 10);
}

const MN_TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l",
  м: "m", н: "n", о: "o", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "kh", ц: "ts",
  ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/** "Утасгүй цэнэглэгч 15W" → "utasgui tsenegleg-15w" маягийн URL slug (кирилл → латин) */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .split("")
    .map((ch) => MN_TRANSLIT[ch] ?? ch)
    .join("")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);
}
