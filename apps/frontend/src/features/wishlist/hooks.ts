import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProductCard } from "@volt/shared";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useMe } from "@/features/auth/hooks";
import { api, getErrorMessage } from "@/lib/api";

const idsKey = ["wishlist", "ids"] as const;

export function useWishlistIds() {
  const { data: user } = useMe();
  const query = useQuery({
    queryKey: idsKey,
    queryFn: async () => new Set((await api.get<{ ids: string[] }>("/wishlist/ids")).data.ids),
    enabled: !!user,
    staleTime: 5 * 60_000,
  });
  return user ? (query.data ?? new Set<string>()) : new Set<string>();
}

export function useWishlist() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: ["wishlist", "list"],
    queryFn: async () => (await api.get<{ products: ProductCard[] }>("/wishlist")).data.products,
    enabled: !!user,
  });
}

/** Зүрхэн товч — нэвтрээгүй бол нэвтрэх хуудас руу */
export function useToggleWishlist() {
  const { data: user } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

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
    onSuccess: (nowSaved) => toast.success(nowSaved ? "Хадгалсан бараанд нэмлээ" : "Хадгалсан бараанаас хаслаа"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["wishlist"] }),
  });

  return (productId: string, saved: boolean) => {
    if (!user) {
      toast.info("Бараа хадгалахын тулд нэвтэрнэ үү");
      navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    mutation.mutate({ productId, saved });
  };
}
