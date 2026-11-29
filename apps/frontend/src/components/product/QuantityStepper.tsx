import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  size?: "sm" | "md";
  label?: string;
}

export function QuantityStepper({ value, min = 1, max, onChange, disabled, size = "md", label = "Тоо ширхэг" }: Props) {
  const btn = cn(
    "flex items-center justify-center rounded-full text-ink transition hover:bg-surface-2 disabled:opacity-35 disabled:hover:bg-transparent",
    size === "sm" ? "size-8" : "size-10",
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center rounded-full bg-surface p-0.5", disabled && "opacity-60")}
    >
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="Хасах">
        <Minus className="size-4" />
      </button>
      <span className={cn("text-center font-medium tabular-nums", size === "sm" ? "w-7 text-sm" : "w-9")} aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Нэмэх">
        <Plus className="size-4" />
      </button>
    </div>
  );
}
