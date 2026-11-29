import type { ReactNode } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "./hooks";

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-5 py-12" aria-busy="true" aria-label="Ачаалж байна">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-5 w-80" />
      <Skeleton className="mt-8 h-64 w-full rounded-lg" />
    </div>
  );
}

/** Нэвтрээгүй бол /login руу, буцах хаягийг хадгалж шилжүүлнэ */
export function RequireAuth({ children, role }: { children: ReactNode; role?: "ADMIN" }) {
  const { data: user, isPending } = useMe();
  const location = useLocation();

  if (isPending) return <PageSkeleton />;
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/** Нэвтэрсэн хэрэглэгчийг login/register хуудаснаас холдуулна */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { data: user, isPending } = useMe();
  const [params] = useSearchParams();
  if (isPending) return <PageSkeleton />;
  // Нэвтэрмэгц ?redirect= руу (жишээ нь /login?redirect=/cart → /cart)
  if (user) return <Navigate to={safeRedirect(params.get("redirect"), "/account")} replace />;
  return <>{children}</>;
}

/** ?redirect=-ийг зөвхөн дотоод хаяг бол зөвшөөрнө (open redirect-ээс сэргийлнэ) */
export function safeRedirect(value: string | null, fallback = "/"): string {
  if (!value) return fallback;
  try {
    const decoded = decodeURIComponent(value);
    return decoded.startsWith("/") && !decoded.startsWith("//") ? decoded : fallback;
  } catch {
    return fallback;
  }
}
