import { create } from "zustand";
import { persist } from "zustand/middleware";
import { asyncJSONStorage } from "./persist";

export const MAX_COMPARE = 4;

export interface CompareItem {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  category: string;
}

interface CompareState {
  items: CompareItem[];
  toggle: (item: CompareItem) => "added" | "removed" | "full";
  remove: (id: string) => void;
  clear: () => void;
}

/** Харьцуулах жагсаалт — 4 хүртэл бараа (вэбтэй ижил дүрэм) */
export const useCompare = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (item) => {
        const items = get().items;
        if (items.some((i) => i.id === item.id)) {
          set({ items: items.filter((i) => i.id !== item.id) });
          return "removed";
        }
        if (items.length >= MAX_COMPARE) return "full";
        set({ items: [...items, item] });
        return "added";
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      clear: () => set({ items: [] }),
    }),
    { name: "sm-compare", version: 1, storage: asyncJSONStorage },
  ),
);
