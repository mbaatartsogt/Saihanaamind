import type { SpotlightBrand } from "@volt/shared";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductRail } from "@/components/product/ProductRail";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Онцлох брэндийн (жишээ нь Anker) тусгай хэсэг.
 * `dark` класс нь доторх бүх өнгийг бараан token руу шилжүүлдэг тул цайвар горимд ч бараан тууз болж ялгарна.
 */
export function SpotlightSection({ spotlight, tone = "dark" }: { spotlight: SpotlightBrand; tone?: "dark" | "light" }) {
  const { brand } = spotlight;
  const all = `/search?brand=${brand.slug}&sort=popular`;
  const titleId = `spotlight-${brand.slug}`;
  const topCategories = spotlight.categories.slice(0, 3).map((c) => c.name);

  return (
    <section
      className={cn("border-y border-line text-ink", tone === "dark" ? "dark bg-canvas" : "bg-surface")}
      aria-labelledby={titleId}
    >
      <div className="mx-auto max-w-7xl px-5 pt-12 lg:px-8 lg:pt-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h2 id={titleId} className="text-[52px] font-semibold leading-none tracking-[-0.05em] sm:text-[72px]">
              {brand.name}
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
              {topCategories.join(", ")} — албан ёсны баталгаатай {spotlight.productCount} бараа.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            variant={tone === "dark" ? "secondary" : "ink"}
            className={cn("lg:mb-1", tone === "dark" && "bg-white text-[#15171c] hover:bg-white/90")}
          >
            <Link to={all}>
              Бүх {brand.name} бараа <ArrowRight />
            </Link>
          </Button>
        </div>

        <ul className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
          {spotlight.categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link
                to={`/category/${c.slug}?brand=${brand.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas/40 px-4 py-2 text-sm font-medium transition-colors hover:border-muted"
              >
                {c.name}
                <span className="text-muted tabular-nums">{c.productCount}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <ProductRail title={`Их борлуулалттай ${brand.name}`} products={spotlight.products} viewAllHref={all} />
    </section>
  );
}
