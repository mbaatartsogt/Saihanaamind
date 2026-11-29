import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@volt/shared";
import { ArrowLeft, ArrowRight, Check, Lock, ShieldCheck, TriangleAlert } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminLogin, useAdminMe } from "@/features/admin/auth";
import { safeRedirect } from "@/features/auth/guards";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { STORE_NAME } from "@/lib/utils";

function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#2b50ec" />
      <path d="M18.5 5 9 18h6l-1.5 9L23 14h-6l1.5-9Z" fill="#fff" />
    </svg>
  );
}

/**
 * Зүүн талын бараан самбар: брэнд, товч уриа, самбарын тухай санаа өгөх жишээ картууд.
 * Картууд зөвхөн чимэглэл (жинхэнэ өгөгдөл биш) тул дэлгэц уншигчаас нуусан.
 */
function Showcase() {
  return (
    <aside className="relative hidden overflow-hidden bg-[#0b0d12] text-white lg:flex lg:flex-col">
      {/* Гэрэл + цэгэн тор */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-32 top-1/3 size-[560px] rounded-full bg-[#2b50ec] opacity-25 blur-[140px]" />
        <div className="absolute -right-24 bottom-0 size-[360px] rounded-full bg-[#8b5cf6] opacity-15 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,.14) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
            maskImage: "radial-gradient(80% 70% at 30% 40%, black, transparent)",
          }}
        />
      </div>

      <div className="relative flex items-center gap-3 px-12 pt-10">
        <BrandMark />
        <span className="leading-tight">
          <span className="block text-[16px] font-semibold tracking-[-0.02em]">{STORE_NAME}</span>
          <span className="block text-[12px] text-white/45">Удирдлагын самбар</span>
        </span>
      </div>

      <div className="relative flex flex-1 flex-col justify-center px-12 py-10">
        <h2 className="max-w-xl text-[40px] font-semibold leading-[1.08] tracking-[-0.04em] xl:text-[44px]">
          Захиалга, нөөц, төлбөр —<br />
          <span className="text-white/55">нэг дороос.</span>
        </h2>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/55">
          QPay, SocialPay, карт, StorePay — бүх төлбөрийг баталгаажуулж, захиалгаа хүргэлт хүртэл хянана.
        </p>

        {/* Жишээ картууд */}
        <div className="relative mt-12 h-[260px] max-w-[480px]" aria-hidden>
          <div className="absolute left-0 top-0 w-[300px] rotate-[-3deg] rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)] backdrop-blur-md">
            <p className="text-[12px] text-white/50">Орлого · 30 хоног</p>
            <p className="mt-1.5 text-[26px] font-semibold tracking-[-0.03em] tabular-nums">₮48,620,000</p>
            <svg viewBox="0 0 260 64" className="mt-3 h-16 w-full" fill="none">
              <defs>
                <linearGradient id="lg-spark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6382ff" stopOpacity=".45" />
                  <stop offset="100%" stopColor="#6382ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 52 C30 48 40 30 70 34 S110 50 135 36 S175 10 200 18 S240 8 260 4 V64 H0Z" fill="url(#lg-spark)" />
              <path d="M0 52 C30 48 40 30 70 34 S110 50 135 36 S175 10 200 18 S240 8 260 4" stroke="#8da3ff" strokeWidth="2.2" />
            </svg>
            <span className="mt-2 inline-flex rounded-full bg-[#3cc48f]/15 px-2 py-0.5 text-[11px] font-semibold text-[#6fe0b1]">↑ 18%</span>
          </div>

          <div className="absolute right-0 top-[128px] w-[300px] rotate-[2.5deg] rounded-2xl border border-white/10 bg-[#14171f]/90 p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-md">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-[#3cc48f]/15 text-[#6fe0b1]">
                <Check className="size-4" strokeWidth={2.6} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block whitespace-nowrap text-[13px] font-medium">Төлбөр баталгаажлаа</span>
                <span className="block text-[12px] text-white/45">QPay · одоо сая</span>
              </span>
              <span className="text-[13px] font-semibold tabular-nums">₮899,000</span>
            </div>
          </div>

          <div className="absolute left-8 top-[214px] w-[260px] rotate-[-1.5deg] rounded-2xl border border-white/10 bg-[#14171f]/90 px-4 py-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-md">
            <div className="flex items-center gap-3">
              <span className="size-2 rounded-full bg-[#f0a34a]" />
              <span className="flex-1 whitespace-nowrap text-[12px] text-white/70">Power bank — 3 үлдсэн</span>
              <span className="text-[11px] text-white/40">нөөц</span>
            </div>
          </div>
        </div>
      </div>

      <p className="relative flex items-center gap-2 px-12 pb-8 text-[12px] text-white/40">
        <Lock className="size-3.5" aria-hidden /> Хамгаалагдсан холболт · Дэлгүүрийн нэвтрэлтээс тусдаа
      </p>
    </aside>
  );
}

/** Админ нэвтрэх хуудас: /admin/login — дэлгүүрийн цэс, холбоосгүй, тусдаа */
export default function AdminLoginPage() {
  usePageTitle("Удирдлага — нэвтрэх");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: me, isPending } = useAdminMe();
  const login = useAdminLogin();
  const [capsLock, setCapsLock] = useState(false);

  // Зөвхөн /admin доторх хаяг руу буцаана
  const target = safeRedirect(params.get("redirect"), "/admin");
  const redirect = target.startsWith("/admin") && !target.startsWith("/admin/login") ? target : "/admin";

  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { login: "", password: "" } });
  const { errors } = form.formState;

  if (isPending) {
    return (
      <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="hidden bg-[#0b0d12] lg:block" />
        <div className="flex items-center justify-center p-6">
          <Skeleton className="h-80 w-full max-w-sm rounded-2xl" />
        </div>
      </div>
    );
  }
  if (me?.role === "ADMIN") return <Navigate to={redirect} replace />;

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: () => navigate(redirect, { replace: true }),
      onError: (err) => {
        if (!applyServerErrors(err, form.setError)) form.setError("root", { message: getErrorMessage(err) });
      },
    }),
  );

  const checkCaps = (e: KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <Showcase />

      <main className="relative flex min-h-dvh flex-col">
        {/* Утсан дээр: бараан брэндийн мөр */}
        <div className="flex items-center justify-between px-6 pt-6 lg:justify-end lg:px-10">
          <span className="flex items-center gap-2.5 lg:hidden">
            <BrandMark className="size-8" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">{STORE_NAME}</span>
          </span>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[380px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-volt-soft px-3 py-1 text-[12px] font-medium text-volt">
              <ShieldCheck className="size-3.5" aria-hidden /> Зөвхөн ажилтанд
            </span>
            <h1 className="mt-4 text-[32px] font-semibold leading-tight tracking-[-0.035em]">Тавтай морил</h1>
            <p className="mt-1.5 text-[15px] text-muted">Удирдлагын самбарт нэвтрэхийн тулд админ бүртгэлээ оруулна уу.</p>

            <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
              {errors.root?.message && (
                <p role="alert" className="flex items-start gap-2 rounded-xl border border-sale/25 bg-sale/8 px-3.5 py-3 text-sm text-sale">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {errors.root.message}
                </p>
              )}
              <Field label="Имэйл" error={errors.login?.message}>
                <Input
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  autoFocus
                  placeholder="admin@saihanaamind.mn"
                  className="h-12 rounded-xl"
                  {...form.register("login")}
                />
              </Field>
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <label htmlFor="admin-password" className="text-sm font-medium">
                    Нууц үг
                  </label>
                  <Link to="/forgot-password" className="text-[13px] font-medium text-volt hover:underline">
                    Нууц үгээ мартсан уу?
                  </Link>
                </div>
                <PasswordInput
                  id="admin-password"
                  autoComplete="current-password"
                  className="h-12 rounded-xl pr-12"
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={errors.password ? "admin-password-error" : capsLock ? "admin-caps" : undefined}
                  onKeyUp={checkCaps}
                  onKeyDown={checkCaps}
                  {...form.register("password")}
                />
                {errors.password?.message ? (
                  <p id="admin-password-error" role="alert" className="mt-1.5 text-[13px] text-sale">
                    {errors.password.message}
                  </p>
                ) : capsLock ? (
                  <p id="admin-caps" className="mt-1.5 flex items-center gap-1.5 text-[13px] text-warning">
                    <TriangleAlert className="size-3.5" aria-hidden /> Caps Lock асаалттай байна
                  </p>
                ) : null}
              </div>

              <Button type="submit" variant="ink" size="lg" className="group h-12 w-full rounded-xl" loading={login.isPending}>
                Нэвтрэх
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Button>
            </form>

            <div className="mt-8 flex items-center gap-3 text-[13px] text-muted">
              <span className="h-px flex-1 bg-line" />
              <Link to="/" className="inline-flex items-center gap-1.5 font-medium hover:text-ink">
                <ArrowLeft className="size-3.5" /> Дэлгүүр рүү буцах
              </Link>
              <span className="h-px flex-1 bg-line" />
            </div>
          </div>
        </div>

        <p className="px-6 pb-6 text-center text-[12px] text-muted lg:hidden">
          <Lock className="mr-1 inline size-3" aria-hidden /> Хамгаалагдсан холболт
        </p>
      </main>
    </div>
  );
}
