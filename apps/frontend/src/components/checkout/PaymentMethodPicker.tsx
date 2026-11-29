import type { PaymentMethod, PaymentMethodOption } from "@volt/shared";
import { CalendarClock, CreditCard, Landmark, QrCode, Smartphone, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Хэрэгсэл бүрийн тэмдэг — брэндийн лого ашиглахгүй, ялгахад хялбар өнгө + дүрс */
export const METHOD_MARK: Record<PaymentMethod, { icon: ReactNode; tone: string }> = {
  QPAY: { icon: <QrCode className="size-5" />, tone: "bg-[#0057b8] text-white" },
  SOCIALPAY: { icon: <Smartphone className="size-5" />, tone: "bg-[#2b2f86] text-white" },
  CARD: { icon: <CreditCard className="size-5" />, tone: "bg-ink text-canvas" },
  MONPAY: { icon: <Wallet className="size-5" />, tone: "bg-[#e5004b] text-white" },
  STOREPAY: { icon: <CalendarClock className="size-5" />, tone: "bg-[#7a3cf0] text-white" },
  BANK_TRANSFER: { icon: <Landmark className="size-5" />, tone: "bg-surface-2 text-ink" },
};

export function MethodMark({ method, className }: { method: PaymentMethod; className?: string }) {
  const m = METHOD_MARK[method];
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-[10px]", m.tone, className)} aria-hidden>
      {m.icon}
    </span>
  );
}

/** Төлбөрийн хэрэгсэл сонгох (radio) */
export function PaymentMethodPicker({
  methods,
  value,
  onChange,
  disabled,
  columns = 2,
  labelledBy,
}: {
  methods: PaymentMethodOption[];
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  disabled?: boolean;
  columns?: 1 | 2;
  labelledBy?: string;
}) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className={cn("grid grid-cols-1 gap-2.5", columns === 2 && "sm:grid-cols-2")}>
      {methods.map((m) => {
        const active = m.method === value;
        return (
          <button
            key={m.method}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(m.method)}
            className={cn(
              "flex min-w-0 items-center gap-3 rounded-lg border p-3.5 text-left transition disabled:opacity-60",
              active ? "border-ink ring-1 ring-ink" : "border-line hover:border-muted/60",
            )}
          >
            <MethodMark method={m.method} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
                {m.label}
                {m.mock && <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning">ТУРШИЛТ</span>}
              </span>
              <span className="block text-[13px] leading-snug text-muted">{m.description}</span>
            </span>
            <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", active ? "border-ink" : "border-line")}>
              {active && <span className="size-2.5 rounded-full bg-ink" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
