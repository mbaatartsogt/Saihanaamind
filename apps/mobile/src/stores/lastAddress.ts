import { create } from "zustand";

/** Сүүлд нэмсэн хаяг — checkout дээр шинэ хаягийг автоматаар сонгоход */
export const useLastAddress = create<{ id: string | null; set: (id: string | null) => void }>()((set) => ({
  id: null,
  set: (id) => set({ id }),
}));
