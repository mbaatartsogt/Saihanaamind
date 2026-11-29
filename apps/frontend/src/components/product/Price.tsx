import { formatMNT } from "@volt/shared";
import { cn } from "@/lib/utils";

interface Props {
  price: number;
  compareAtPrice?: number | null;
  /** Олон variant-тай бол "-аас" нэмнэ */
  from?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: { price: "text-[15px]", compare: "text-[13px]" },
  md: { price: "text-lg", compare: "text-sm" },
  lg: { price: "text-[28px] tracking-[-0.02em]", compare: "text-base" },
};

export function Price({ price, compareAtPrice, from, size = "sm", className }: Props) {
  const s = sizes[size];
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className={cn("font-semibold tabular-nums", s.price, compareAtPrice && "text-sale")}>
        {formatMNT(price)}
        {from && <span className="text-[0.8em] font-normal text-muted">-аас</span>}
      </span>
      {compareAtPrice ? (
        <span className={cn("tabular-nums text-muted line-through", s.compare)}>
          <span className="sr-only">Хуучин үнэ </span>
          {formatMNT(compareAtPrice)}
        </span>
      ) : null}
    </div>
  );
}
