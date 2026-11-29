import type { ProductCard as ProductCardData } from "@volt/shared";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

interface Props {
  title: string;
  description?: string;
  products?: ProductCardData[];
  loading?: boolean;
  viewAllHref?: string;
  action?: ReactNode;
}

/** Хэвтээ гүйдэг бараан эгнээ (утсан дээр хуруугаар, том дэлгэцэнд сумаар) */
export function ProductRail({ title, description, products, loading, viewAllHref }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  if (!loading && products && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14" aria-labelledby={`rail-${title}`}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id={`rail-${title}`} className="text-2xl font-semibold tracking-[-0.025em] sm:text-[28px]">
            {title}
          </h2>
          {description && <p className="mt-1 text-[15px] text-muted">{description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="group/all inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-[14px] font-medium text-ink ring-1 ring-inset ring-line transition-colors hover:bg-surface"
            >
              Бүгдийг үзэх
              <ArrowRight className="size-4 transition-transform group-hover/all:translate-x-0.5" />
            </Link>
          )}
          <div className="hidden gap-1 md:flex">
            <button type="button" onClick={() => scroll(-1)} aria-label="Өмнөх" className="flex size-9 items-center justify-center rounded-full ring-1 ring-inset ring-line transition-colors hover:bg-surface">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => scroll(1)} aria-label="Дараах" className="flex size-9 items-center justify-center rounded-full ring-1 ring-inset ring-line transition-colors hover:bg-surface">
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={ref}
        className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] lg:-mx-8 lg:scroll-px-8 lg:gap-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {(loading || !products ? Array.from({ length: 5 }, () => null) : products).map((p, i) => (
          <div key={p?.id ?? i} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc(25%-18px)]">
            {p ? <ProductCard product={p} /> : <ProductCardSkeleton />}
          </div>
        ))}
      </div>
    </section>
  );
}
