import { MAX_CART_LINES, MAX_QTY_PER_ITEM } from "@volt/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Зочны сагс — зөвхөн variantId, тоо (үнэ хадгалахгүй!).
 * Үнийг үргэлж серверээс (/cart/quote) авна. Нэвтрэхэд серверийн сагс руу нэгтгэнэ.
 * Купон код зочин, нэвтэрсэн хэрэглэгч хоёуланд энд хадгалагдана.
 */
export interface GuestLine {
  variantId: string;
  quantity: number;
}

interface CartState {
  items: GuestLine[];
  couponCode: string | null;
  /** Нэмсэн тоо (хязгаараар таслагдсан байж болно) буцаана */
  add: (variantId: string, quantity: number, maxQuantity?: number) => number;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  setCoupon: (code: string | null) => void;
}

export const useGuestCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: null,
      add: (variantId, quantity, maxQuantity = MAX_QTY_PER_ITEM) => {
        const cap = Math.min(maxQuantity, MAX_QTY_PER_ITEM);
        const items = [...get().items];
        const existing = items.find((i) => i.variantId === variantId);
        const before = existing?.quantity ?? 0;
        const next = Math.min(before + quantity, cap);
        if (existing) existing.quantity = next;
        else if (items.length < MAX_CART_LINES && next > 0) items.push({ variantId, quantity: next });
        set({ items: items.map((i) => ({ ...i })) });
        return next - before;
      },
      setQuantity: (variantId, quantity) =>
        set({
          items: get().items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: Math.max(1, Math.min(quantity, MAX_QTY_PER_ITEM)) } : i,
          ),
        }),
      remove: (variantId) => set({ items: get().items.filter((i) => i.variantId !== variantId) }),
      clear: () => set({ items: [] }),
      setCoupon: (couponCode) => set({ couponCode }),
    }),
    { name: "volt-cart", version: 1 },
  ),
);
