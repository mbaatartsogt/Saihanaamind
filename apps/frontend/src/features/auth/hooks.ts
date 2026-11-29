import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AuthChannelsResponse,
  ChangePasswordInput,
  LoginInput,
  PublicUser,
  RegisterInput,
  ResetPasswordInput,
  SendContactCodeInput,
  SendOtpInput,
  SendOtpResponse,
  UpdateProfileInput,
  VerifyContactInput,
} from "@volt/shared";
import axios from "axios";
import { api } from "@/lib/api";

export const meKey = ["auth", "me"] as const;

/** Нэвтэрсэн хэрэглэгч, зочин бол null */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: async (): Promise<PublicUser | null> => {
      try {
        const { data } = await api.get<{ user: PublicUser }>("/auth/me");
        return data.user;
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

function useSetMe() {
  const qc = useQueryClient();
  return (user: PublicUser | null) => qc.setQueryData(meKey, user);
}

export function useLogin() {
  const setMe = useSetMe();
  return useMutation({
    mutationFn: async (input: LoginInput) => (await api.post<{ user: PublicUser }>("/auth/login", input)).data.user,
    onSuccess: setMe,
  });
}

export function useRegister() {
  const setMe = useSetMe();
  return useMutation({
    mutationFn: async (input: RegisterInput) => (await api.post<{ user: PublicUser }>("/auth/register", input)).data.user,
    onSuccess: setMe,
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout");
    },
    onSettled: () => {
      qc.setQueryData(meKey, null);
      // Хэрэглэгчийн хувийн өгөгдлийг cache-ээс цэвэрлэнэ
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
    },
  });
}

/** Аль сувгаар (утас / имэйл) бүртгүүлэх боломжтой */
export function useAuthChannels() {
  return useQuery({
    queryKey: ["auth", "channels"],
    queryFn: async () => (await api.get<AuthChannelsResponse>("/auth/channels")).data,
    staleTime: 10 * 60_000,
  });
}

/** Бүртгэл / нууц үг сэргээх код илгээх */
export function useSendOtp() {
  return useMutation({
    mutationFn: async (input: SendOtpInput) => (await api.post<SendOtpResponse>("/auth/otp", input)).data,
  });
}

/** Профайл: утас / имэйл рүү баталгаажуулах код */
export function useSendContactCode() {
  return useMutation({
    mutationFn: async (input: SendContactCodeInput) => (await api.post<SendOtpResponse>("/users/me/contact/code", input)).data,
  });
}

export function useVerifyContact() {
  const setMe = useSetMe();
  return useMutation({
    mutationFn: async (input: VerifyContactInput) =>
      (await api.post<{ user: PublicUser }>("/users/me/contact/verify", input)).data.user,
    onSuccess: setMe,
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (input: ResetPasswordInput) =>
      (await api.post<{ message: string }>("/auth/reset-password", input)).data.message,
  });
}

export function useUpdateProfile() {
  const setMe = useSetMe();
  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => (await api.patch<{ user: PublicUser }>("/users/me", input)).data.user,
    onSuccess: setMe,
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) =>
      (await api.patch<{ message: string }>("/users/me/password", input)).data.message,
  });
}
