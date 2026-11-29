import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-line" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-amber-400" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function RatingSummary({ value, count, className }: { value: number; count: number; className?: string }) {
  if (count === 0) return <span className={cn("text-[13px] text-muted", className)}>Сэтгэгдэлгүй</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] text-muted", className)}>
      <Stars value={value} size={13} />
      <span>
        <span className="font-medium text-ink">{value.toFixed(1)}</span> ({count})
      </span>
      <span className="sr-only">
        5-аас {value.toFixed(1)} үнэлгээ, {count} сэтгэгдэл
      </span>
    </span>
  );
}
