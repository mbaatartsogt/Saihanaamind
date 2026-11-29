import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { HeroSlider } from "@/components/catalog/HeroSlider";
import { LineupStage } from "@/components/catalog/LineupStage";
import { ShelfWall } from "@/components/catalog/ShelfWall";
import { SpotlightSection } from "@/components/catalog/SpotlightSection";
import { ProductRail } from "@/components/product/ProductRail";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHome } from "@/features/catalog/hooks";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";


export default function HomePage() {
  usePageTitle();
  const { data, isPending, isError, error, refetch } = useHome();

  if (isError) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <p className="font-semibold">Нүүр хуудсыг ачаалж чадсангүй</p>
        <p className="mt-1 text-sm text-muted">{getErrorMessage(error)}</p>
        <Button variant="outline" className="mt-6" onClick={() => refetch()}>
          Дахин ачаалах
        </Button>
      </div>
    );
  }

  return (
    <>
      <HeroSlider banners={data?.heroBanners} loading={isPending} />

      {data && data.spotlights.length > 0 && (
        <div className="mt-10 lg:mt-14">
          {data.spotlights.map((sp, i) =>
            // Anker — тавиурт хана, IQ Brand — тайзан дээрх эгнээ; бусад брэнд энгийн хэсэг
            sp.brand.slug === "anker" ? (
              <ShelfWall key={sp.brand.id} spotlight={sp} />
            ) : sp.brand.slug === "iqmeet" ? (
              <LineupStage key={sp.brand.id} spotlight={sp} />
            ) : (
              <SpotlightSection key={sp.brand.id} spotlight={sp} tone={i % 2 === 0 ? "dark" : "light"} />
            ),
          )}
        </div>
      )}

      {/* Ангилал */}
      <section className="mx-auto max-w-7xl px-5 pt-12 lg:px-8 lg:pt-16" aria-labelledby="cat-title">
        <div className="flex items-end justify-between gap-4">
          <h2 id="cat-title" className="text-2xl font-semibold tracking-[-0.025em] sm:text-[28px]">
            Ангиллаар үзэх
          </h2>
          <Link
            to="/categories"
            className="group/all inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-[14px] font-medium ring-1 ring-inset ring-line transition-colors hover:bg-surface"
          >
            Бүгд
            <ArrowRight className="size-4 transition-transform group-hover/all:translate-x-0.5" />
          </Link>
        </div>
        <ul className="-mx-5 mt-6 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-8 lg:gap-4 lg:px-0 [&::-webkit-scrollbar]:hidden">
          {(isPending ? Array.from({ length: 8 }, () => null) : data!.categories).map((c, i) => (
            <li key={c?.id ?? i} className="shrink-0">
              {c ? (
                <Link
                  to={`/category/${c.slug}`}
                  className="group/cat flex h-full w-[112px] flex-col items-center gap-3 rounded-2xl bg-surface px-2 pb-4 pt-5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface-2 lg:w-auto"
                >
                  <span className="flex size-14 items-center justify-center rounded-full bg-canvas shadow-[0_1px_2px_rgba(16,24,40,0.06)] transition-colors group-hover/cat:bg-volt group-hover/cat:text-volt-ink">
                    <CategoryIcon name={c.icon} className="size-6" />
                  </span>
                  <span className="text-[13px] font-medium leading-tight">{c.name}</span>
                </Link>
              ) : (
                <Skeleton className="h-[124px] w-[112px] rounded-2xl lg:w-auto" />
              )}
            </li>
          ))}
        </ul>
      </section>

      <ProductRail title="Онцлох бараа" products={data?.featured} loading={isPending} viewAllHref="/search?sort=popular" />
      <ProductRail
        title="Хямдралтай"
        description="Нөөц дуустал үргэлжилнэ"
        products={data?.onSale}
        loading={isPending}
        viewAllHref="/search?onSale=true&sort=discount"
      />

      {/* Promo banner-ууд */}
      {data && data.promoBanners.length > 0 && (
        <section className="mx-auto grid max-w-7xl gap-4 px-5 py-4 md:grid-cols-2 lg:px-8" aria-label="Урамшуулал">
          {data.promoBanners.map((b) => (
            <Link
              key={b.id}
              to={b.linkUrl ?? "#"}
              className="group relative block overflow-hidden rounded-2xl"
            >
              <img src={assetUrl(b.imageUrl)} alt="" className="aspect-[5/2] w-full object-cover object-[80%_50%] transition-transform duration-700 group-hover:scale-[1.03]" />
              <div className={cn("absolute inset-y-0 left-0 flex max-w-[55%] flex-col justify-center p-6 sm:p-8", b.theme === "light" ? "text-white" : "text-[#15171c]")}>
                <h3 className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{b.title}</h3>
                {b.subtitle && <p className="mt-1 text-sm opacity-75 sm:text-[15px]">{b.subtitle}</p>}
                <span
                  className={cn(
                    "mt-5 inline-flex h-9 w-fit items-center gap-1 rounded-full px-4 text-sm font-medium transition-transform group-hover:translate-x-0.5",
                    b.theme === "light" ? "bg-white text-[#15171c]" : "bg-[#15171c] text-white",
                  )}
                >
                  {b.buttonText ?? "Үзэх"}
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </section>
      )}

      <ProductRail title="Шинээр ирсэн" products={data?.newArrivals} loading={isPending} viewAllHref="/search?sort=newest" />
      <ProductRail title="Их борлуулалттай" products={data?.bestSellers} loading={isPending} viewAllHref="/search?sort=popular" />

      {/* Брэндүүд */}
      {data && (
        <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8" aria-labelledby="brands-title">
          <h2 id="brands-title" className="text-2xl font-semibold tracking-[-0.025em] sm:text-[28px]">
            Брэндүүд
          </h2>
          <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7 lg:gap-4">
            {data.brands.map((b) => (
              <li key={b.id}>
                <Link
                  to={`/search?brand=${b.slug}`}
                  className="flex h-20 flex-col items-center justify-center rounded-2xl bg-surface text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface-2"
                >
                  <span className="text-[17px] font-bold tracking-[-0.03em]">{b.name}</span>
                  <span className="text-xs text-muted">{b.productCount} бараа</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );
}
