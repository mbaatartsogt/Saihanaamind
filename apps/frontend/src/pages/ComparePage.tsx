import { GitCompareArrows, X } from "lucide-react";
import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { Price } from "@/components/product/Price";
import { RatingSummary } from "@/components/product/Rating";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompare } from "@/features/catalog/hooks";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";
import { useCompareStore } from "@/stores/compare";

export default function ComparePage() {
  usePageTitle("Харьцуулах");
  const { items, remove, clear } = useCompareStore();
  const ids = items.map((i) => i.id);
  const { data, isPending } = useCompare(ids);
  const [onlyDiff, setOnlyDiff] = useState(false);

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-5 py-24 text-center">
        <GitCompareArrows className="size-10 text-muted" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-5 text-2xl font-semibold">Харьцуулах бараа алга</h1>
        <p className="mt-2 text-muted">Барааны хуудсан дээрх "Харьцуулах" товчоор 2–4 бараа сонгоно.</p>
        <Button asChild className="mt-8">
          <Link to="/">Бараа үзэх</Link>
        </Button>
      </div>
    );
  }

  const products = data?.products ?? [];
  const rows = (data?.rows ?? []).filter((r) => !onlyDiff || new Set(r.values.map((v) => v ?? "—")).size > 1);
  const n = Math.max(products.length, 1);
  const cols = `150px repeat(${n}, minmax(0,1fr))`;
  let lastGroup = "";

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">Харьцуулах</h1>
        <div className="flex items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="size-4 accent-[var(--volt)]" />
            Зөвхөн ялгааг харуулах
          </label>
          <button type="button" onClick={clear} className="text-sm text-muted hover:text-ink">
            Бүгдийг арилгах
          </button>
        </div>
      </div>
      {items.length === 1 && <p className="mt-2 text-muted">Харьцуулахын тулд дор хаяж нэг бараа нэмнэ үү.</p>}

      {isPending ? (
        <Skeleton className="mt-8 h-96 w-full" />
      ) : (
        <div className="-mx-5 mt-8 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          <div role="table" aria-label="Барааны харьцуулалт" style={{ minWidth: 150 + n * 190 }}>
            <div role="row" className="sticky top-0 grid gap-4 bg-canvas pb-6" style={{ gridTemplateColumns: cols }}>
              <div role="columnheader" />
              {products.map((p) => (
                <div role="columnheader" key={p.id}>
                  <div className="relative max-w-[260px]">
                    <Link to={`/products/${p.slug}`} className="block aspect-square rounded-lg bg-surface">
                      {p.image && <img src={assetUrl(p.image.url)} alt={p.image.alt} className="size-full object-contain p-[10%]" />}
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      aria-label={`${p.name}-г хасах`}
                      className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-canvas/85 shadow-sm hover:bg-canvas"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="mt-3 text-[13px] text-muted">{p.brand.name}</p>
                  <Link to={`/products/${p.slug}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                  <Price className="mt-1" price={p.price} compareAtPrice={p.compareAtPrice} from={p.hasPriceRange} />
                  <RatingSummary className="mt-1" value={p.avgRating} count={p.reviewCount} />
                </div>
              ))}
            </div>

            {rows.map((r) => {
              const header = r.group !== lastGroup ? r.group : null;
              lastGroup = r.group;
              return (
                <Fragment key={r.group + r.key}>
                  {header && (
                    <div role="row" className="mt-4 border-b border-line pb-2">
                      <span role="rowheader" className="text-sm font-semibold">
                        {header}
                      </span>
                    </div>
                  )}
                  <div role="row" className="grid gap-4 border-b border-line py-3 text-[15px]" style={{ gridTemplateColumns: cols }}>
                    <span role="rowheader" className="text-muted">
                      {r.key}
                    </span>
                    {r.values.map((v, i) => (
                      <span role="cell" key={i} className={cn(!v && "text-muted")}>
                        {v ?? "—"}
                      </span>
                    ))}
                  </div>
                </Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
