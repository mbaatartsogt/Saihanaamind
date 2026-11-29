import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address, AddressInput } from "@volt/shared";
import { api } from "@/lib/api";

export const addressesKey = ["addresses"] as const;

export function useAddresses() {
  return useQuery({
    queryKey: addressesKey,
    queryFn: async () => (await api.get<{ addresses: Address[] }>("/addresses")).data.addresses,
  });
}

export function useSaveAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AddressInput }) => {
      const res = id
        ? await api.patch<{ address: Address }>(`/addresses/${id}`, input)
        : await api.post<{ address: Address }>("/addresses", input);
      return res.data.address;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: addressesKey }),
  });
}

export function useSetDefaultAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.patch<{ addresses: Address[] }>(`/addresses/${id}/default`)).data.addresses,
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
