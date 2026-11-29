import { MAX_QTY_PER_ITEM, type VariantDto } from "@volt/shared";
import { GitCompareArrows, ShieldCheck, Truck, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Gallery } from "@/components/product/Gallery";
import { Price } from "@/components/product/Price";
import { WishlistButton } from "@/components/product/ProductCard";
import { ProductRail } from "@/components/product/ProductRail";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { RatingSummary } from "@/components/product/Rating";
import { Reviews } from "@/components/product/Reviews";
import { defaultVariant, VariantPicker } from "@/components/product/VariantPicker";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartActions } from "@/features/cart/hooks";
import { useProduct, useRelated } from "@/features/catalog/hooks";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";
import { MAX_COMPARE, useCompareStore } from "@/stores/compare";
import NotFoundPage from "./NotFoundPage";

function StockLabel({ v }: { v: VariantDto }) {
  if (v.stockStatus === "out_of_stock") return <span className="text-sale">Дууссан</span>;
  if (v.stockStatus === "low_stock") return <span className="text-warning">Цөөн үлдсэн — {v.stock} ширхэг</span>;
  return <span className="text-success">Нөөцөд байгаа</span>;
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:grid-cols-2 lg:px-8" aria-busy="true">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-8 h-24 w-full" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: product, isPending, isError, error } = useProduct(slug);
  const { data: related, isPending: relatedPending } = useRelated(slug);
  const { add } = useCartActions();
  const compare = useCompareStore();
  const [qty, setQty] = useState(1);

  usePageTitle(product?.metaTitle ?? product?.name);
  useEffect(() => {
    if (!product?.metaDescription) return;
    document.querySelector('meta[name="description"]')?.setAttribute("content", product.metaDescription);
  }, [product?.metaDescription]);

  const selected = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find((v) => v.id === params.get("variant")) ?? defaultVariant(product.variants);
  }, [product, params]);

  const images = useMemo(() => {
    if (!product) return [];
    const forColor = product.images.filter((i) => i.color && i.color === selected?.color);
    return forColor.length ? forColor : product.images;
  }, [product, selected?.color]);

  useEffect(() => setQty(1), [selected?.id]);

  if (isError) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return <NotFoundPage />;
    return <p className="py-24 text-center text-muted">{getErrorMessage(error)}</p>;
  }
  if (isPending || !product || !selected) return <ProductSkeleton />;

  const soldOut = selected.stockStatus === "out_of_stock";
  const maxQty = Math.min(selected.stock, MAX_QTY_PER_ITEM);
  const inCompare = compare.items.some((i) => i.id === product.id);

  const selectVariant = (v: VariantDto) => {
    const next = new URLSearchParams(params);
    next.set("variant", v.id);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const addToCart = (goToCart = false) =>
    add.mutate(
      { variantId: selected.id, quantity: qty, maxQuantity: maxQty },
      {
        onSuccess: () => {
          if (goToCart) navigate("/cart");
          else
            toast.success("Сагсанд нэмэгдлээ", {
              description: `${product.name} — ${selected.name}`,
              action: { label: "Сагс харах", onClick: () => navigate("/cart") },
            });
        },
        onError: (err) => toast.error(getErrorMessage(err, err instanceof Error ? err.message : undefined)),
      },
    );

  const toggleCompare = () => {
    const res = compare.toggle({
      id: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image?.url ?? null,
      category: product.category.name,
    });
    if (res === "full") toast.error(`Хамгийн ихдээ ${MAX_COMPARE} бараа харьцуулна`);
    else if (res === "added") toast.success("Харьцуулахад нэмлээ");
  };

  return (
    <>
      <div className="mx-auto w-full max-w-7xl px-5 pt-5 lg:px-8 lg:pt-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link to="/" className="hover:text-ink">
                Нүүр
              </Link>
            </li>
            {product.breadcrumb.map((c) => (
              <li key={c.id} className="flex items-center gap-1.5">
                <span aria-hidden>/</span>
                <Link to={`/category/${c.slug}`} className="hover:text-ink">
                  {c.name}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-5 grid gap-8 md:grid-cols-2 lg:gap-16">
          <Gallery images={images} name={product.name} />

          <div className="min-w-0">
            <Link to={`/search?brand=${product.brand.slug}`} className="text-sm font-medium text-muted hover:text-ink">
              {product.brand.name}
            </Link>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.03em] sm:text-[36px]">{product.name}</h1>
            <a href="#reviews" className="mt-2 inline-block">
              <RatingSummary value={product.avgRating} count={product.reviewCount} />
            </a>
            {product.shortDescription && <p className="mt-4 max-w-prose leading-relaxed text-muted">{product.shortDescription}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Price price={selected.price} compareAtPrice={selected.compareAtPrice} size="lg" />
              {selected.discountPercent > 0 && (
                <span className="rounded-full bg-sale px-2.5 py-1 text-sm font-semibold text-white">-{selected.discountPercent}%</span>
              )}
            </div>
            <p className="mt-1 text-sm" aria-live="polite">
              <StockLabel v={selected} />
            </p>

            <div className="mt-8 border-t border-line pt-8">
              <VariantPicker variants={product.variants} selected={selected} onSelect={selectVariant} />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {!soldOut && <QuantityStepper value={qty} max={Math.max(1, maxQty)} onChange={setQty} />}
              <Button size="lg" className="min-w-0 flex-1" disabled={soldOut} loading={add.isPending} onClick={() => addToCart(false)}>
                {soldOut ? "Дууссан" : "Сагсанд нэмэх"}
              </Button>
              <WishlistButton productId={product.id} className="size-13 bg-surface shadow-none hover:bg-surface-2" />
            </div>
            {!soldOut && (
              <Button size="lg" variant="ink" className="mt-3 w-full" disabled={add.isPending} onClick={() => addToCart(true)}>
                Шууд авах
              </Button>
            )}
            <button
              type="button"
              onClick={toggleCompare}
              aria-pressed={inCompare}
              className={cn("mt-4 inline-flex items-center gap-2 text-sm font-medium", inCompare ? "text-volt" : "text-muted hover:text-ink")}
            >
              <GitCompareArrows className="size-4" />
              {inCompare ? "Харьцуулахад нэмсэн" : "Харьцуулах"}
            </button>

            <ul className="mt-8 grid gap-4 rounded-2xl bg-surface p-5 text-sm sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3">
              <li className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas"><Truck className="size-[18px]" aria-hidden /></span>
                <span>
                  <span className="block font-medium">Хүргэлт</span>
                  <span className="text-muted">УБ 24 цагт, орон нутаг 2–5 хоног</span>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas"><ShieldCheck className="size-[18px]" aria-hidden /></span>
                <span>
                  <span className="block font-medium">Баталгаа</span>
                  <span className="text-muted">Албан ёсны, НӨАТ-ын баримттай</span>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas"><Wallet className="size-[18px]" aria-hidden /></span>
                <span>
                  <span className="block font-medium">Төлбөр</span>
                  <span className="text-muted">QPay, карт, MonPay, StorePay</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Тайлбар + үзүүлэлт */}
        <div className="mt-16 grid gap-12 border-t border-line pt-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <section aria-labelledby="desc-title">
            <h2 id="desc-title" className="text-2xl font-semibold tracking-[-0.02em]">
              Тайлбар
            </h2>
            <div className="mt-4 max-w-prose space-y-4 leading-relaxed text-ink/85">
              {product.description.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>
          <section aria-labelledby="specs-title">
            <h2 id="specs-title" className="text-2xl font-semibold tracking-[-0.02em]">
              Техникийн үзүүлэлт
            </h2>
            <div className="mt-4 space-y-6">
              {product.specs.map((g) => (
                <table key={g.group} className="w-full text-[15px]">
                  <caption className="pb-2 text-left text-sm font-semibold text-muted">{g.group}</caption>
                  <tbody>
                    {g.items.map((s) => (
                      <tr key={s.key} className="border-t border-line">
                        <th scope="row" className="w-2/5 py-2.5 pr-4 text-left align-top font-normal text-muted">
                          {s.key}
                        </th>
                        <td className="py-2.5">{s.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </div>
          </section>
        </div>

        <section id="reviews" aria-labelledby="reviews-title" className="mt-16 scroll-mt-32 border-t border-line pt-12">
          <h2 id="reviews-title" className="mb-8 text-2xl font-semibold tracking-[-0.02em]">
            Сэтгэгдэл
          </h2>
          <Reviews slug={product.slug} />
        </section>
      </div>

      <div className="mt-8 border-t border-line">
        <ProductRail title="Төстэй бараа" products={related} loading={relatedPending} />
      </div>
    </>
  );
}
