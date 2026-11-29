import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LoginInput, PublicUser } from "@volt/shared";
import axios from "axios";
import { useEffect, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { api, setAdminSessionExpiredHandler } from "@/lib/api";

export const ADMIN_LOGIN_PATH = "/admin/login";

/**
 * Админы session дэлгүүрийнхээс бүрэн тусдаа (volt_admin_* cookie, /api/v1/admin/auth/*).
 * Иймээс админ нэвтэрсэн ч дэлгүүр дээр "нэвтэрсэн" харагдахгүй, эсрэгээрээ ч мөн адил.
 */
export const adminMeKey = ["admin-auth", "me"] as const;

export function useAdminMe() {
  return useQuery({
    queryKey: adminMeKey,
    queryFn: async (): Promise<PublicUser | null> => {
      try {
        return (await api.get<{ user: PublicUser }>("/admin/auth/me")).data.user;
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useAdminLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LoginInput) => (await api.post<{ user: PublicUser }>("/admin/auth/login", input)).data.user,
    onSuccess: (user) => {
      qc.removeQueries({ queryKey: ["admin"] });
      qc.setQueryData(adminMeKey, user);
    },
  });
}

export function useAdminLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => api.post("/admin/auth/logout"),
    onSettled: () => {
      qc.setQueryData(adminMeKey, null);
      qc.removeQueries({ queryKey: ["admin"] });
    },
  });
}

/** Админ session дуусвал (refresh амжилтгүй) нэвтрэх хуудас руу */
function useAdminSessionExpiry() {
  const qc = useQueryClient();
  useEffect(() => {
    setAdminSessionExpiredHandler(() => qc.setQueryData(adminMeKey, null));
  }, [qc]);
}

/** Админ хэсгийн хамгаалалт: админ биш бол /admin/login руу (дэлгүүрийн нэвтрэх хуудас руу биш) */
export function RequireAdmin({ children }: { children: ReactNode }) {
  useAdminSessionExpiry();
  const { data: user, isPending } = useAdminMe();
  const location = useLocation();

  if (isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface" aria-busy="true" aria-label="Ачаалж байна">
        <Skeleton className="h-64 w-full max-w-sm rounded-lg" />
      </div>
    );
  }
  if (!user || user.role !== "ADMIN") {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`${ADMIN_LOGIN_PATH}?redirect=${redirect}`} replace />;
  }
  return <>{children}</>;
}
