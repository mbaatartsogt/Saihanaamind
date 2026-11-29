import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ChangePasswordInput,
  LoginInput,
  PublicUser,
  RegisterInput,
  ResetPasswordInput,
  SendOtpInput,
  SendOtpResponse,
  UpdateProfileInput,
} from "@volt/shared";
import { api, currentRefreshToken, hasSession, loadTokens, saveTokens, type Tokens } from "@/lib/api";

export const meKey = ["me"] as const;

/** Нэвтэрсэн хэрэглэгч (token байхгүй бол null, сервер рүү хүсэлт явуулахгүй) */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: async (): Promise<PublicUser | null> => {
      if (!hasSession()) await loadTokens();
      if (!hasSession()) return null;
      try {
        return (await api.get<{ user: PublicUser }>("/auth/me")).user;
      } catch (err) {
        // Refresh амжилтгүй болбол session устсан байна
        if (!hasSession()) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

type SessionResponse = { user: PublicUser; tokens: Tokens | null };

function useSessionMutation<TInput>(fn: (input: TInput) => Promise<SessionResponse>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TInput) => {
      const r = await fn(input);
      if (r.tokens) await saveTokens(r.tokens);
      return r.user;
    },
    onSuccess: (user) => {
      qc.setQueryData(meKey, user);
      // Хэрэглэгчийн өгөгдлийг шинээр татна
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    },
  });
}

export function useLogin() {
  return useSessionMutation((input: LoginInput) => api.post<SessionResponse>("/auth/login", input, { skipRefresh: true }));
}

export function useRegister() {
  return useSessionMutation((input: RegisterInput) => api.post<SessionResponse>("/auth/register", input, { skipRefresh: true }));
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const refreshToken = currentRefreshToken();
      try {
        if (refreshToken) await api.post("/auth/logout", { refreshToken }, { skipRefresh: true });
      } finally {
        await saveTokens(null);
      }
    },
    onSettled: () => {
      qc.setQueryData(meKey, null);
      qc.removeQueries({ predicate: (q) => ["cart", "orders", "addresses", "wishlist"].includes(String(q.queryKey[0])) });
    },
  });
}

/** Бүртгэл / нууц үг сэргээх код (SMS эсвэл имэйл) */
export function useSendOtp() {
  return useMutation({
    mutationFn: (input: SendOtpInput) => api.post<SendOtpResponse>("/auth/otp", input, { skipRefresh: true }),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (input: ResetPasswordInput) =>
      (await api.post<{ message: string }>("/auth/reset-password", input, { skipRefresh: true })).message,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => (await api.patch<{ user: PublicUser }>("/users/me", input)).user,
    onSuccess: (user) => qc.setQueryData(meKey, user),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => (await api.patch<{ message: string }>("/users/me/password", input)).message,
  });
}
