import { MAX_QTY_PER_ITEM, type ProductCard as ProductCardData } from "@volt/shared";
import { Heart, Loader2, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useCartActions } from "@/features/cart/hooks";
import { getErrorMessage } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useToggleWishlist, useWishlistIds } from "@/features/wishlist/hooks";
import { assetUrl, cn } from "@/lib/utils";
import { Price } from "./Price";
import { RatingSummary } from "./Rating";

export function WishlistButton({ productId, className }: { productId: string; className?: string }) {
  const ids = useWishlistIds();
  const toggle = useToggleWishlist();
  const saved = ids.has(productId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId, saved);
      }}
      aria-pressed={saved}
      aria-label={saved ? "Хадгалсан бараанаас хасах" : "Хадгалах"}
      className={cn(
        "flex size-9 items-center justify-center rounded-full bg-canvas/85 text-ink shadow-sm backdrop-blur transition hover:scale-105",
        className,
      )}
    >
      <Heart className={cn("size-[18px]", saved && "fill-sale text-sale")} strokeWidth={1.8} />
    </button>
  );
}

/** Картаас шууд сагсанд нэмэх товч (ганц сонголттой бараанд) */
function QuickAddButton({ product }: { product: ProductCardData }) {
  const { add } = useCartActions();
  const navigate = useNavigate();
  const quick = product.quickAdd;
  if (!quick) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        add.mutate(
          { variantId: quick.variantId, quantity: 1, maxQuantity: Math.min(quick.stock, MAX_QTY_PER_ITEM) },
          {
            onSuccess: () =>
              toast.success("Сагсанд нэмэгдлээ", {
                description: product.name,
                action: { label: "Сагс харах", onClick: () => navigate("/cart") },
              }),
            onError: (err) => toast.error(getErrorMessage(err, err instanceof Error ? err.message : undefined)),
          },
        );
      }}
      disabled={add.isPending}
      aria-label={`${product.name} — сагсанд нэмэх`}
      title="Сагсанд нэмэх"
      className={cn(
        "absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-full bg-ink text-canvas shadow-lg shadow-black/15 transition-all duration-200",
        "hover:scale-105 focus-visible:opacity-100 disabled:opacity-60",
        "lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100",
      )}
    >
      {add.isPending ? <Loader2 className="size-[18px] animate-spin" /> : <Plus className="size-5" strokeWidth={2.2} />}
    </button>
  );
}

export function ProductCard({ product, priority }: { product: ProductCardData; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative">
        <Link
          to={`/products/${product.slug}`}
          className={cn(
            "relative block aspect-square overflow-hidden rounded-2xl bg-surface",
            "ring-1 ring-inset ring-black/[0.03] transition-shadow duration-300 group-hover:shadow-[0_12px_32px_-12px_rgba(16,24,40,0.18)] dark:ring-white/[0.04]",
          )}
          aria-label={product.name}
        >
          <span
            className="pointer-events-none absolute inset-x-[12%] bottom-[8%] top-[18%] rounded-full bg-white/70 blur-2xl dark:bg-white/[0.04]"
            aria-hidden
          />
          {product.image && (
            <img
              src={assetUrl(product.image.url)}
              alt={product.image.alt}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className={cn(
                "absolute inset-0 size-full object-contain p-[10%] transition-transform duration-500 ease-out group-hover:scale-[1.06]",
                !product.inStock && "opacity-50 grayscale",
              )}
            />
          )}
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {product.discountPercent > 0 && (
              <span className="rounded-full bg-sale px-2.5 py-1 text-[11.5px] font-bold leading-none text-white">
                -{product.discountPercent}%
              </span>
            )}
            {product.isNew && product.discountPercent === 0 && (
              <span className="rounded-full bg-volt px-2.5 py-1 text-[11.5px] font-semibold leading-none text-volt-ink">Шинэ</span>
            )}
            {!product.inStock && (
              <span className="rounded-full bg-canvas/90 px-2.5 py-1 text-[11.5px] font-medium leading-none text-muted backdrop-blur">
                Дууссан
              </span>
            )}
          </div>
        </Link>
        <WishlistButton productId={product.id} className="absolute right-3 top-3" />
        <QuickAddButton product={product} />
      </div>

      <div className="mt-3.5 flex flex-1 flex-col gap-1 px-1">
        <p className="text-[12.5px] font-medium text-muted">{product.brand.name}</p>
        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug tracking-[-0.005em]">
          <Link to={`/products/${product.slug}`} className="hover:text-ink/75">
            {product.name}
          </Link>
        </h3>
        {product.colors.length > 1 && (
          <div className="mt-0.5 flex items-center gap-1" aria-label={`${product.colors.length} өнгө`}>
            {product.colors.slice(0, 5).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="size-3 rounded-full border border-black/10 dark:border-white/15"
                style={{ backgroundColor: c.hex ?? undefined }}
              />
            ))}
            {product.colors.length > 5 && <span className="text-xs text-muted">+{product.colors.length - 5}</span>}
          </div>
        )}
        <Price
          className="mt-auto pt-1.5"
          price={product.price}
          compareAtPrice={product.compareAtPrice}
          from={product.hasPriceRange}
        />
        <RatingSummary value={product.avgRating} count={product.reviewCount} />
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-square w-full rounded-2xl" />
      <Skeleton className="mt-3 h-3.5 w-16" />
      <Skeleton className="mt-2 h-4 w-4/5" />
      <Skeleton className="mt-3 h-5 w-28" />
    </div>
  );
}

export function ProductGrid({
  products,
  loading,
  skeletonCount = 8,
  className,
}: {
  products?: ProductCardData[];
  loading?: boolean;
  skeletonCount?: number;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6", className)}>
      {loading || !products
        ? Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
    </div>
  );
}
