import type { VariantDto } from "@volt/shared";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type Axis = "color" | "storage" | "ram";
const AXIS_LABEL: Record<Axis, string> = { color: "Өнгө", storage: "Санах ой", ram: "RAM" };

/** Сонгосон тэнхлэгийн утгыг өөрчлөхөд бусад сонголтыг аль болох хадгалж хамгийн тохирох variant-ыг олно */
export function pickVariant(variants: VariantDto[], current: VariantDto, axis: Axis, value: string): VariantDto {
  const candidates = variants.filter((v) => v[axis] === value);
  const others = (["color", "storage", "ram"] as Axis[]).filter((a) => a !== axis);
  const score = (v: VariantDto) => others.filter((a) => v[a] === current[a]).length * 2 + (v.stockStatus !== "out_of_stock" ? 1 : 0);
  return candidates.sort((a, b) => score(b) - score(a))[0] ?? current;
}

/** Анхны сонголт: нөөцөд байгаа хамгийн хямд */
export function defaultVariant(variants: VariantDto[]): VariantDto | undefined {
  const inStock = variants.filter((v) => v.stockStatus !== "out_of_stock");
  return [...(inStock.length ? inStock : variants)].sort((a, b) => a.price - b.price)[0];
}

export function VariantPicker({
  variants,
  selected,
  onSelect,
}: {
  variants: VariantDto[];
  selected: VariantDto;
  onSelect: (v: VariantDto) => void;
}) {
  const axes = (["color", "storage", "ram"] as Axis[]).filter((axis) => {
    const values = new Set(variants.map((v) => v[axis]).filter(Boolean));
    return axis === "color" ? values.size >= 1 : values.size > 1;
  });

  return (
    <div className="space-y-6">
      {axes.map((axis) => {
        const options = [...new Map(variants.filter((v) => v[axis]).map((v) => [v[axis]!, v])).values()];
        return (
          <fieldset key={axis}>
            <legend className="mb-3 text-sm">
              <span className="font-semibold">{AXIS_LABEL[axis]}</span>
              {axis === "color" && <span className="ml-2 text-muted">{selected.color}</span>}
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {options.map((opt) => {
                const value = opt[axis]!;
                const active = selected[axis] === value;
                // Бусад сонголттойгоо хослох variant байгаа эсэх
                const match = variants.find(
                  (v) => v[axis] === value && (["color", "storage", "ram"] as Axis[]).every((a) => a === axis || !selected[a] || v[a] === selected[a]),
                );
                const soldOut = match ? match.stockStatus === "out_of_stock" : variants.filter((v) => v[axis] === value).every((v) => v.stockStatus === "out_of_stock");
                const dim = !match || soldOut;

                if (axis === "color") {
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onSelect(pickVariant(variants, selected, axis, value))}
                      aria-pressed={active}
                      aria-label={`${value}${soldOut ? " (дууссан)" : ""}`}
                      title={value}
                      className={cn(
                        "relative flex size-10 items-center justify-center rounded-full ring-offset-2 ring-offset-canvas transition",
                        active ? "ring-2 ring-ink" : "ring-1 ring-line hover:ring-muted",
                      )}
                    >
                      <span
                        className={cn("size-8 rounded-full border border-black/10 dark:border-white/15", dim && "opacity-40")}
                        style={{ backgroundColor: opt.colorHex ?? undefined }}
                      />
                      {active && <Check className="absolute size-4 text-white mix-blend-difference" aria-hidden />}
                    </button>
                  );
                }

                const price = match?.price;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onSelect(pickVariant(variants, selected, axis, value))}
                    aria-pressed={active}
                    className={cn(
                      "min-w-[96px] rounded-lg border px-4 py-2.5 text-left transition",
                      active ? "border-ink ring-1 ring-ink" : "border-line hover:border-muted/60",
                      dim && !active && "text-muted",
                    )}
                  >
                    <span className={cn("block text-[15px] font-semibold", soldOut && "line-through decoration-muted")}>{value}</span>
                    {price !== undefined && (
                      <span className="block text-xs text-muted tabular-nums">₮{price.toLocaleString("en-US")}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
