import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ChangePaymentMethodInput,
  CreateOrderInput,
  CreateOrderResponse,
  OrderDto,
  OrderSummaryDto,
  PaymentMethodsResponse,
  PaymentStatusResponse,
} from "@volt/shared";
import { api } from "@/lib/api";
import { useMe } from "./auth";
import { cartKey } from "./cart";

export const orderKey = (n: string) => ["orders", n] as const;

export function useOrders() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: ["orders", "list"],
    queryFn: async () => (await api.get<{ orders: OrderSummaryDto[] }>("/orders")).orders,
    enabled: !!user,
  });
}

export function useOrder(orderNumber: string | undefined) {
  return useQuery({
    queryKey: orderKey(orderNumber ?? ""),
    queryFn: async () => (await api.get<{ order: OrderDto }>(`/orders/${orderNumber}`)).order,
    enabled: !!orderNumber,
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => api.post<CreateOrderResponse>("/orders", input),
    onSuccess: (data) => {
      qc.setQueryData(orderKey(data.order.orderNumber), data.order);
      qc.invalidateQueries({ queryKey: cartKey });
      qc.invalidateQueries({ queryKey: ["orders", "list"] });
    },
  });
}

/** Төлбөрийн төлөв — PENDING үед 3 секунд тутам шалгана */
export function usePaymentStatus(orderNumber: string, enabled: boolean) {
  return useQuery({
    queryKey: ["payment-status", orderNumber],
    queryFn: () => api.get<PaymentStatusResponse>(`/payments/${orderNumber}/status`),
    enabled,
    refetchInterval: (q) => {
      const d = q.state.data;
      if (!d) return 3000;
      return d.orderStatus === "PENDING" && d.paymentStatus === "PENDING" ? 3000 : false;
    },
    staleTime: 0,
    gcTime: 0,
  });
}

function useOrderMutation<TVars>(orderNumber: string, fn: (vars: TVars) => Promise<OrderDto | void>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (order) => {
      if (order) qc.setQueryData(orderKey(orderNumber), order);
      qc.invalidateQueries({ queryKey: orderKey(orderNumber) });
      qc.invalidateQueries({ queryKey: ["payment-status", orderNumber] });
      qc.invalidateQueries({ queryKey: ["orders", "list"] });
    },
  });
}

export function useRegenerateInvoice(orderNumber: string) {
  return useOrderMutation(orderNumber, async () => (await api.post<{ order: OrderDto }>(`/payments/${orderNumber}/regenerate`)).order);
}

export function useCancelOrder(orderNumber: string) {
  return useOrderMutation(orderNumber, async () => (await api.post<{ order: OrderDto }>(`/orders/${orderNumber}/cancel`)).order);
}

export function usePaymentMethods() {
  return useQuery({
    queryKey: ["payment-methods"],
    queryFn: async () => (await api.get<PaymentMethodsResponse>("/payments/methods")).methods,
    staleTime: 5 * 60_000,
  });
}

export function useChangePaymentMethod(orderNumber: string) {
  return useOrderMutation(orderNumber, async (input: ChangePaymentMethodInput) =>
    (await api.post<{ order: OrderDto }>(`/payments/${orderNumber}/method`, input)).order,
  );
}

/** Зөвхөн туршилтын (mock) горимд: төлсөн мэт болгоно */
export function useMockPay(orderNumber: string) {
  return useOrderMutation(orderNumber, async (amount?: number) => {
    await api.post(`/payments/mock/${orderNumber}/pay`, amount ? { amount } : {});
  });
}
