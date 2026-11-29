import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address, AddressInput, ProductCard, SiteSettingsResponse } from "@volt/shared";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { toast } from "@/components/Toast";
import { api, getErrorMessage } from "@/lib/api";
import { useLastAddress } from "@/stores/lastAddress";
import { useMe } from "./auth";

// ───────────── Хадгалсан бараа ─────────────

const idsKey = ["wishlist", "ids"] as const;

export function useWishlistIds() {
  const { data: user } = useMe();
  const query = useQuery({
    queryKey: idsKey,
    queryFn: async () => new Set((await api.get<{ ids: string[] }>("/wishlist/ids")).ids),
    enabled: !!user,
    staleTime: 5 * 60_000,
  });
  return user ? (query.data ?? new Set<string>()) : new Set<string>();
}

export function useWishlist() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: ["wishlist", "list"],
    queryFn: async () => (await api.get<{ products: ProductCard[] }>("/wishlist")).products,
    enabled: !!user,
  });
}

/** Зүрхэн товч — нэвтрээгүй бол нэвтрэх цонх нээнэ */
export function useToggleWishlist() {
  const { data: user } = useMe();
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ productId, saved }: { productId: string; saved: boolean }) => {
      if (saved) await api.delete(`/wishlist/${productId}`);
      else await api.post(`/wishlist/${productId}`);
      return !saved;
    },
    onMutate: async ({ productId, saved }) => {
      await qc.cancelQueries({ queryKey: idsKey });
      const prev = qc.getQueryData<Set<string>>(idsKey);
      const next = new Set(prev);
      if (saved) next.delete(productId);
      else next.add(productId);
      qc.setQueryData(idsKey, next);
      return { prev };
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(idsKey, ctx.prev);
      toast.error(getErrorMessage(err));
    },
    onSuccess: (nowSaved) => {
      if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => undefined);
      toast.success(nowSaved ? "Хадгалсан бараанд нэмлээ" : "Хадгалсан бараанаас хаслаа");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["wishlist"] }),
  });

  return (productId: string, saved: boolean) => {
    if (!user) {
      toast.info("Бараа хадгалахын тулд нэвтэрнэ үү");
      router.push("/login");
      return;
    }
    mutation.mutate({ productId, saved });
  };
}

// ───────────── Хаяг ─────────────

export const addressesKey = ["addresses"] as const;

export function useAddresses() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: addressesKey,
    queryFn: async () => (await api.get<{ addresses: Address[] }>("/addresses")).addresses,
    enabled: !!user,
  });
}

export function useSaveAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AddressInput }) => {
      const res = id
        ? await api.patch<{ address: Address }>(`/addresses/${id}`, input)
        : await api.post<{ address: Address }>("/addresses", input);
      return res.address;
    },
    onSuccess: (saved, { id }) => {
      if (!id) useLastAddress.getState().set(saved.id);
      return qc.invalidateQueries({ queryKey: addressesKey });
    },
  });
}

export function useSetDefaultAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.patch<{ addresses: Address[] }>(`/addresses/${id}/default`)).addresses,
    onSuccess: (addresses) => qc.setQueryData(addressesKey, addresses),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/addresses/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: addressesKey }),
  });
}

// ───────────── Сайтын тохиргоо (холбоо барих, сошиал, давуу тал) ─────────────

export function useSiteSettings() {
  return useQuery({
    queryKey: ["site"],
    queryFn: () => api.get<SiteSettingsResponse>("/site"),
    staleTime: 10 * 60_000,
  });
}
