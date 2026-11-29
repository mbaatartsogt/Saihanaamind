import { formatMNT, type ProductFacets } from "@volt/shared";
import { Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FilterState {
  brand: string[];
  ram: string[];
  storage: string[];
  color: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  onSale: boolean;
}

interface Props {
  facets: ProductFacets;
  value: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  /** Брэнд шүүлтийг нуух (жишээ нь брэндийн хуудсанд) */
  hideBrand?: boolean;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0 last:border-0">
      {/* float: legend-ийг fieldset-ийн хүрээнээс салгаж ердийн гарчиг шиг байрлуулна */}
      <legend className="float-left mb-3 w-full text-[15px] font-semibold">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        active ? "border-ink bg-ink text-canvas" : "border-line hover:border-muted/60",
      )}
    >
      {children}
    </button>
  );
}

function PriceFilter({ facets, value, onChange }: Pick<Props, "facets" | "value" | "onChange">) {
  const [min, setMin] = useState(value.minPrice?.toString() ?? "");
  const [max, setMax] = useState(value.maxPrice?.toString() ?? "");
  useEffect(() => {
    setMin(value.minPrice?.toString() ?? "");
    setMax(value.maxPrice?.toString() ?? "");
  }, [value.minPrice, value.maxPrice]);

  const parse = (s: string) => {
    const n = Number(s.replace(/[^\d]/g, ""));
    return s.trim() && Number.isFinite(n) ? n : undefined;
  };
  const apply = () => {
    let lo = parse(min);
    let hi = parse(max);
    if (lo !== undefined && hi !== undefined && lo > hi) [lo, hi] = [hi, lo];
    onChange({ minPrice: lo, maxPrice: hi });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">Доод үнэ</span>
          <input
            inputMode="numeric"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            placeholder={formatMNT(facets.price.min)}
            className="h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-volt"
          />
        </label>
        <span className="text-muted" aria-hidden>
          –
        </span>
        <label className="flex-1">
          <span className="sr-only">Дээд үнэ</span>
          <input
            inputMode="numeric"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder={formatMNT(facets.price.max)}
            className="h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-volt"
          />
        </label>
      </div>
      <Button type="submit" variant="secondary" size="sm" className="mt-3 w-full">
        Үнээр шүүх
      </Button>
    </form>
  );
}

export function FilterPanel({ facets, value, onChange, hideBrand }: Props) {
  return (
    <div>
      <Section title="Төлөв">
        <div className="space-y-2.5">
          {(
            [
              ["inStock", "Зөвхөн нөөцөд байгаа"],
              ["onSale", "Хямдралтай"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-3 text-[15px]">
              <input
                type="checkbox"
                checked={value[key]}
                onChange={(e) => onChange({ [key]: e.target.checked })}
                className="size-[18px] accent-[var(--volt)]"
              />
              {label}
            </label>
          ))}
        </div>
      </Section>

      {!hideBrand && facets.brands.length > 0 && (
        <Section title="Брэнд">
          <ul className="space-y-2.5">
            {facets.brands.map((b) => (
              <li key={b.value}>
                <label className="flex cursor-pointer items-center gap-3 text-[15px]">
                  <input
                    type="checkbox"
                    checked={value.brand.includes(b.value)}
                    onChange={() => onChange({ brand: toggle(value.brand, b.value) })}
                    className="size-[18px] accent-[var(--volt)]"
                  />
                  <span className="flex-1">{b.label}</span>
                  <span className="text-xs text-muted tabular-nums">{b.count}</span>
                </label>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {facets.price.max > 0 && (
        <Section title="Үнэ">
          <PriceFilter facets={facets} value={value} onChange={onChange} />
        </Section>
      )}

      {facets.storage.length > 1 && (
        <Section title="Санах ой">
          <div className="flex flex-wrap gap-2">
            {facets.storage.map((o) => (
              <Chip key={o.value} active={value.storage.includes(o.value)} onClick={() => onChange({ storage: toggle(value.storage, o.value) })}>
                {o.label}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {facets.ram.length > 1 && (
        <Section title="RAM">
          <div className="flex flex-wrap gap-2">
            {facets.ram.map((o) => (
              <Chip key={o.value} active={value.ram.includes(o.value)} onClick={() => onChange({ ram: toggle(value.ram, o.value) })}>
                {o.label}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {facets.colors.length > 1 && (
        <Section title="Өнгө">
          <ul className="grid grid-cols-1 gap-1">
            {facets.colors.slice(0, 24).map((o) => {
              const active = value.color.includes(o.value);
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ color: toggle(value.color, o.value) })}
                    className={cn("flex w-full items-center gap-3 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-surface", active && "bg-surface")}
                  >
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-full border border-black/10 dark:border-white/15"
                      style={{ backgroundColor: o.hex ?? undefined }}
                    >
                      {active && <Check className="size-3.5 text-white mix-blend-difference" />}
                    </span>
                    <span className="flex-1 truncate">{o.label}</span>
                    <span className="text-xs text-muted tabular-nums">{o.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </div>
  );
}
