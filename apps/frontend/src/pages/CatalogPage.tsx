import { formatMNT, PRODUCT_SORT_LABELS, PRODUCT_SORTS, type ProductSort } from "@volt/shared";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FilterPanel, type FilterState } from "@/components/catalog/FilterPanel";
import { Pagination } from "@/components/catalog/Pagination";
import { ProductGrid } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts, type ProductQuery } from "@/features/catalog/hooks";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import NotFoundPage from "./NotFoundPage";

const PAGE_SIZE = 24;
const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
const num = (v: string | null) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** /category/:slug болон /search хоёулаа энэ хуудсыг ашиглана. Бүх төлөв URL-д. */
export default function CatalogPage() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = params.get("q") ?? undefined;
  const sortParam = params.get("sort") as ProductSort | null;
  const sort: ProductSort = sortParam && PRODUCT_SORTS.includes(sortParam) ? sortParam : q ? "popular" : "newest";
  const page = Math.max(1, num(params.get("page")) ?? 1);

  const filters: FilterState = {
    brand: list(params.get("brand")),
    ram: list(params.get("ram")),
    storage: list(params.get("storage")),
    color: list(params.get("color")),
    minPrice: num(params.get("minPrice")),
    maxPrice: num(params.get("maxPrice")),
    inStock: params.get("inStock") === "true",
    onSale: params.get("onSale") === "true",
  };

  const query: ProductQuery = { ...filters, q, category: slug, sort, page, limit: PAGE_SIZE };
  const { data, isPending, isFetching, isError, error } = useProducts(query);

  const update = (patch: Record<string, string | string[] | number | boolean | undefined>, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === false || v === "" || (Array.isArray(v) && v.length === 0)) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join(",") : String(v));
    }
    if (resetPage) next.delete("page");
    setParams(next, { replace: false, preventScrollReset: true });
  };

  const clearAll = () => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    setParams(next);
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; remove: () => void }[] = [];
    const brandLabel = (s: string) => data?.facets.brands.find((b) => b.value === s)?.label ?? s;
    filters.brand.forEach((b) => chips.push({ key: `b${b}`, label: brandLabel(b), remove: () => update({ brand: filters.brand.filter((x) => x !== b) }) }));
    (["storage", "ram", "color"] as const).forEach((k) =>
      filters[k].forEach((v) => chips.push({ key: k + v, label: v, remove: () => update({ [k]: filters[k].filter((x) => x !== v) }) })),
    );
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      chips.push({
        key: "price",
        label: `${filters.minPrice !== undefined ? formatMNT(filters.minPrice) : "₮0"} – ${filters.maxPrice !== undefined ? formatMNT(filters.maxPrice) : "∞"}`,
        remove: () => update({ minPrice: undefined, maxPrice: undefined }),
      });
    }
    if (filters.inStock) chips.push({ key: "stock", label: "Нөөцөд байгаа", remove: () => update({ inStock: undefined }) });
    if (filters.onSale) chips.push({ key: "sale", label: "Хямдралтай", remove: () => update({ onSale: undefined }) });
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, data?.facets]);

  const category = data?.category;
  const title = slug
    ? (category?.name ?? "")
    : q
      ? `“${q}” хайлтын үр дүн`
      : filters.brand.length === 1 && data
        ? (data.facets.brands.find((b) => b.value === filters.brand[0])?.label ?? "Бүх бараа")
        : filters.onSale
          ? "Хямдралтай бараа"
          : "Бүх бараа";
  usePageTitle(title || undefined);

  if (isError && (error as { response?: { status?: number } })?.response?.status === 404) return <NotFoundPage />;

  const panel = data && (
    <FilterPanel
      facets={data.facets}
      value={filters}
      onChange={(patch) => update(patch as Record<string, string[] | number | boolean | undefined>)}
    />
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-6 lg:px-8 lg:py-10">
      {/* Гарчиг */}
      <div>
        {category?.parent && (
          <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted">
            <Link to={`/category/${category.parent.slug}`} className="hover:text-ink">
              {category.parent.name}
            </Link>
          </nav>
        )}
        {isPending && slug ? (
          <Skeleton className="h-10 w-64" />
        ) : (
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">{title}</h1>
        )}
        {category?.description && <p className="mt-1 text-muted">{category.description}</p>}
        {category && category.children.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {category.children.map((c) => (
              <li key={c.id}>
                <Link to={`/category/${c.slug}`} className="inline-block rounded-full bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-2">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        {/* Шүүлт — том дэлгэц */}
        <aside className="hidden lg:block" aria-label="Шүүлт">
          {panel ?? (
            <div className="space-y-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0">
          {/* Эрэмбэлэлт, тоо */}
          <div className="flex items-center justify-between gap-3">
            <p className="whitespace-nowrap text-sm text-muted" aria-live="polite">
              {data ? `${data.total} бараа` : " "}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal /> Шүүлт{activeChips.length > 0 && ` (${activeChips.length})`}
              </Button>
              <label className="flex items-center gap-2 text-sm">
                <span className="hidden text-muted sm:inline">Эрэмбэ</span>
                <Select value={sort} onChange={(e) => update({ sort: e.target.value })} className="h-9 w-auto rounded-full text-sm">
                  {PRODUCT_SORTS.map((s) => (
                    <option key={s} value={s}>
                      {PRODUCT_SORT_LABELS[s]}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          </div>

          {activeChips.length > 0 && (
            <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Идэвхтэй шүүлт">
              {activeChips.map((c) => (
                <li key={c.key}>
                  <button
                    type="button"
                    onClick={c.remove}
                    className="inline-flex items-center gap-1.5 rounded-full bg-volt-soft py-1.5 pl-3.5 pr-2.5 text-sm text-volt"
                    aria-label={`${c.label} шүүлтийг арилгах`}
                  >
                    {c.label} <X className="size-3.5" />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={clearAll} className="px-2 text-sm text-muted hover:text-ink">
                  Бүгдийг арилгах
                </button>
              </li>
            </ul>
          )}

          <div className={isFetching && !isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {isError ? (
              <p className="py-20 text-center text-muted">{getErrorMessage(error)}</p>
            ) : data && data.items.length === 0 ? (
              <div className="flex flex-col items-center py-20 text-center">
                <p className="text-lg font-semibold">Тохирох бараа олдсонгүй</p>
                <p className="mt-1 max-w-sm text-muted">
                  {q ? "Өөр үгээр хайж үзээрэй, эсвэл шүүлтээ багасгаарай." : "Шүүлтээ багасгаж үзээрэй."}
                </p>
                {activeChips.length > 0 && (
                  <Button variant="secondary" className="mt-6" onClick={clearAll}>
                    Шүүлтийг арилгах
                  </Button>
                )}
              </div>
            ) : (
              <ProductGrid className="mt-6 lg:grid-cols-3" products={data?.items} loading={isPending} skeletonCount={9} />
            )}
          </div>

          {data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onChange={(p) => {
                update({ page: p > 1 ? p : undefined }, false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
        </div>
      </div>

      {/* Шүүлт — утас */}
      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        {filtersOpen && (
          <DialogContent title="Шүүлт">
            {panel}
            <div className="sticky -bottom-6 -mx-6 -mb-6 mt-4 flex gap-2 border-t border-line bg-canvas px-6 pb-6 pt-4">
              {activeChips.length > 0 && (
                <Button variant="ghost" onClick={clearAll}>
                  Арилгах
                </Button>
              )}
              <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
                {data ? `${data.total} бараа харах` : "Харах"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
