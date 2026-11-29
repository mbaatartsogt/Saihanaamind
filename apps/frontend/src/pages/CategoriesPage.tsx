import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { Skeleton } from "@/components/ui/skeleton";
import { spotlightCategorySlugs, useCategories, useSpotlights } from "@/features/catalog/hooks";
import { usePageTitle } from "@/lib/usePageTitle";

/** Утсан дээрх "Ангилал" таб — бүх ангилал, дэд ангилал */
export default function CategoriesPage() {
  usePageTitle("Ангилал");
  const { data, isPending } = useCategories();
  const { data: spotlights } = useSpotlights();
  const featured = spotlightCategorySlugs(spotlights);
  // Онцлох брэндийн бараатай ангиллууд эхэнд
  const ordered = data
    ? [...data].sort(
        (a, b) =>
          Number([b.slug, ...b.children.map((c) => c.slug)].some((s) => featured.has(s))) -
          Number([a.slug, ...a.children.map((c) => c.slug)].some((s) => featured.has(s))),
      )
    : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Ангилал</h1>
      {spotlights && spotlights.length > 0 && (
        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {spotlights.map((sp, i) => (
            <li key={sp.brand.id} className="min-w-0">
              <Link
                to={`/search?brand=${sp.brand.slug}&sort=popular`}
                className={`flex items-center justify-between gap-4 rounded-lg p-5 text-ink ${i % 2 === 0 ? "dark bg-canvas" : "border border-line bg-surface"}`}
              >
                <span className="min-w-0">
                  <span className="block text-2xl font-semibold tracking-[-0.03em]">{sp.brand.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {sp.productCount} бараа — {sp.categories.slice(0, 2).map((c) => c.name).join(", ")}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ul className="mt-6 space-y-3">
        {isPending
          ? Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)
          : ordered?.map((c) => (
              <li key={c.id} className="overflow-hidden rounded-lg bg-surface">
                <Link to={`/category/${c.slug}`} className="flex items-center gap-4 p-4 hover:bg-surface-2">
                  <CategoryIcon name={c.icon} className="size-7" />
                  <span className="flex-1">
                    <span className="block font-medium">{c.name}</span>
                    <span className="text-sm text-muted">{c.productCount} бараа</span>
                  </span>
                  <ChevronRight className="size-5 text-muted" />
                </Link>
                {c.children.length > 0 && (
                  <ul className="flex flex-wrap gap-2 px-4 pb-4">
                    {c.children.map((ch) => (
                      <li key={ch.id}>
                        <Link to={`/category/${ch.slug}`} className="inline-block rounded-full bg-canvas px-3.5 py-1.5 text-sm hover:bg-surface-2">
                          {ch.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
      </ul>
    </div>
  );
}
