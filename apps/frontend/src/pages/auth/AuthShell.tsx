import { DEFAULT_FOOTER } from "@volt/shared";
import type { ReactNode } from "react";
import { useSiteSettings } from "@/features/site/hooks";

interface Props {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}


/** Нэвтрэх / бүртгүүлэх хуудасны нийтлэг бүтэц */
export function AuthShell({ title, subtitle, children, footer }: Props) {
  const { data } = useSiteSettings();
  const perks = (data?.footer ?? DEFAULT_FOOTER).perks.slice(0, 3);
  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-10 lg:px-8 lg:py-10">
      <aside className="relative hidden overflow-hidden rounded-xl bg-surface p-12 lg:flex lg:flex-col lg:justify-between">
        <p className="max-w-md text-[44px] font-semibold leading-[1.05] tracking-[-0.035em]">
          Шинэ төхөөрөмж тань нэг товшилтын зайд.
        </p>
        <dl className="relative z-10 grid gap-6">
          {perks.map((p) => (
            <div key={p.title} className="max-w-sm">
              <dt className="font-semibold">{p.title}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-muted">{p.text}</dd>
            </div>
          ))}
        </dl>
        {/* Цэнэгийн импульс — брэндийн дүрс */}
        <svg viewBox="0 0 200 200" aria-hidden className="pointer-events-none absolute -bottom-16 -right-20 size-[420px] text-volt/[0.07]">
          <path d="M116 10 52 112h40l-10 78 66-108h-40l8-72Z" fill="currentColor" />
        </svg>
      </aside>

      <section className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-6">
        <div className="mx-auto w-full max-w-[400px]">
          <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-center text-[15px] text-muted">{footer}</div>}
        </div>
      </section>
    </div>
  );
}
