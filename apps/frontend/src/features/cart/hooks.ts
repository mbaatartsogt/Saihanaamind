import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SHIPPING_DEFAULTS, type CartView } from "@volt/shared";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useMe } from "@/features/auth/hooks";
import { api, getErrorMessage } from "@/lib/api";
import { useGuestCart } from "@/stores/cart";

const EMPTY: CartView = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  discount: 0,
  shippingFee: 0,
  shippingEstimated: true,
  freeShippingThreshold: SHIPPING_DEFAULTS.freeThreshold,
  remainingForFreeShipping: SHIPPING_DEFAULTS.freeThreshold,
  total: 0,
  coupon: null,
  couponError: null,
  canCheckout: false,
};

export const cartKey = ["cart"] as const;

/**
 * Нэгдсэн сагс: нэвтэрсэн бол серверийн сагс, зочин бол localStorage + /cart/quote.
 * Аль ч тохиолдолд үнийг сервер тооцоолно.
 */
export function useCart(opts: { city?: string } = {}) {
  const { city } = opts;
  const { data: user, isPending: userPending } = useMe();
  const guestItems = useGuestCart((s) => s.items);
  const couponCode = useGuestCart((s) => s.couponCode) ?? undefined;
  const isGuest = !userPending && !user;

  const userCart = useQuery({
    queryKey: [...cartKey, "user", couponCode, city],
    queryFn: async () => (await api.get<{ cart: CartView }>("/cart", { params: { couponCode, city } })).data.cart,
    enabled: !!user,
    placeholderData: keepPreviousData,
  });

  const guestCart = useQuery({
    queryKey: [...cartKey, "guest", guestItems, couponCode],
    queryFn: async () => (await api.post<{ cart: CartView }>("/cart/quote", { items: guestItems, couponCode })).data.cart,
    enabled: isGuest && guestItems.length > 0,
    placeholderData: keepPreviousData,
  });

  const active = user ? userCart : guestCart;
  const cart = isGuest && guestItems.length === 0 ? EMPTY : (active.data ?? null);

  return {
    cart,
    isGuest,
    isLoading: userPending || (cart === null && active.isPending),
    isFetching: active.isFetching,
    isError: active.isError,
    refetch: active.refetch,
  };
}

/** Header-ийн тоо: зочинд хүсэлтгүйгээр, нэвтэрсэнд серверийн сагснаас */
export function useCartCount() {
  const { data: user } = useMe();
  const guestCount = useGuestCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const { cart } = useCart();
  return user ? (cart?.itemCount ?? 0) : guestCount;
}

export function useCartActions() {
  const { data: user } = useMe();
  const guest = useGuestCart();
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: cartKey });

  const add = useMutation({
    mutationFn: async ({ variantId, quantity, maxQuantity }: { variantId: string; quantity: number; maxQuantity: number }) => {
      if (user) {
        await api.post("/cart/items", { variantId, quantity });
        return quantity;
      }
      const added = guest.add(variantId, quantity, maxQuantity);
      if (added === 0) throw new Error("Энэ барааг сагсанд хамгийн ихээр нэмсэн байна");
      return added;
    },
    onSuccess: invalidate,
  });

  const setQuantity = useMutation({
    mutationFn: async ({ variantId, quantity }: { variantId: string; quantity: number }) => {
      if (user) await api.patch(`/cart/items/${variantId}`, { quantity });
      else guest.setQuantity(variantId, quantity);
    },
    onSuccess: invalidate,
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: async (variantId: string) => {
      if (user) await api.delete(`/cart/items/${variantId}`);
      else guest.remove(variantId);
    },
    onSuccess: invalidate,
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return { add, setQuantity, remove, setCoupon: guest.setCoupon };
}

/**
 * Нэвтрэх мөчид зочны сагсыг серверийн сагс руу нэгтгэнэ.
 * App-ийн нэг газар (RootLayout) нэг удаа mount хийнэ.
 */
export function CartSync() {
  const { data: user } = useMe();
  const qc = useQueryClient();
  const prevUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const userId = user?.id ?? null;
    const prev = prevUserId.current;
    prevUserId.current = userId;
    if (!userId || prev === userId) return;

    const { items, clear } = useGuestCart.getState();
    if (items.length === 0) return;

    api
      .post<{ cart: CartView }>("/cart/merge", { items })
      .then(() => {
        clear();
        qc.invalidateQueries({ queryKey: cartKey });
        if (prev === null) toast.success("Таны сагсан дахь бараа хадгалагдлаа");
      })
      .catch(() => {
        // Нэгтгэж чадаагүй бол зочны сагсыг устгахгүй — дараа дахин оролдоно
      });
  }, [user?.id, qc]);

  return null;
}
