import { formatMNT, type CartLine } from "@volt/shared";
import { AlertCircle, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Price } from "@/components/product/Price";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart, useCartActions } from "@/features/cart/hooks";
import { useGuestCart } from "@/stores/cart";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";

const ISSUE_TEXT: Record<NonNullable<CartLine["issue"]>, string> = {
  UNAVAILABLE: "Энэ бараа худалдаанаас гарсан байна. Сагснаас хасна уу.",
  OUT_OF_STOCK: "Уучлаарай, энэ бараа дууссан байна.",
  QTY_REDUCED: "Нөөц хүрэлцэхгүй байна. Тоог багасгана уу.",
};

function Line({ line }: { line: CartLine }) {
  const { setQuantity, remove } = useCartActions();
  const busy = setQuantity.isPending || remove.isPending;
  const href = line.slug ? `/products/${line.slug}?variant=${line.variantId}` : undefined;

  return (
    <li className={cn("flex gap-4 py-6", busy && "opacity-60")}>
      <Link to={href ?? "#"} className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-surface sm:size-28" tabIndex={-1} aria-hidden>
        {line.image && <img src={assetUrl(line.image.url)} alt="" className="size-[82%] object-contain" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {href ? (
              <Link to={href} className="font-medium hover:underline">
                {line.name}
              </Link>
            ) : (
              <span className="font-medium">{line.name}</span>
            )}
            {line.variantName && <p className="mt-0.5 text-sm text-muted">{line.variantName}</p>}
          </div>
          <p className="shrink-0 font-semibold tabular-nums">{formatMNT(line.lineTotal)}</p>
        </div>

        {line.issue && (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-sale" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" /> {ISSUE_TEXT[line.issue]}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <div className="flex items-center gap-3">
            {line.issue !== "UNAVAILABLE" && line.issue !== "OUT_OF_STOCK" && (
              <QuantityStepper
                size="sm"
                value={line.quantity}
                max={Math.max(line.maxQuantity, 1)}
                disabled={busy}
                onChange={(q) => setQuantity.mutate({ variantId: line.variantId, quantity: q })}
              />
            )}
            <Price price={line.unitPrice} compareAtPrice={line.compareAtPrice} className="hidden text-sm sm:flex" />
          </div>
          <button
            type="button"
            onClick={() => remove.mutate(line.variantId)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm text-muted hover:bg-surface hover:text-ink"
            aria-label={`${line.name}-г сагснаас хасах`}
          >
            <Trash2 className="size-4" />
            <span className="hidden sm:inline">Хасах</span>
          </button>
        </div>
      </div>
    </li>
  );
}

function CouponForm() {
  const { cart } = useCart();
  const couponCode = useGuestCart((s) => s.couponCode);
  const setCoupon = useGuestCart((s) => s.setCoupon);
  const [code, setCode] = useState("");
  const handled = useRef<string | null>(null);

  // Сервер купоныг хүлээн аваагүй бол мэдэгдэл харуулаад арилгана
  useEffect(() => {
    if (!cart || !couponCode || handled.current === couponCode) return;
    if (cart.coupon?.code === couponCode) {
      handled.current = couponCode;
      toast.success(`${couponCode} купон хэрэглэгдлээ`);
    } else if (cart.couponError) {
      handled.current = couponCode;
      toast.error(cart.couponError);
      setCoupon(null);
    }
  }, [cart, couponCode, setCoupon]);

  if (cart?.coupon) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-volt-soft px-3 py-2.5 text-sm text-volt">
        <span className="flex min-w-0 items-center gap-2">
          <Tag className="size-4 shrink-0" />
          <span className="truncate">
            <b>{cart.coupon.code}</b>
            {cart.coupon.description && ` — ${cart.coupon.description}`}
          </span>
        </span>
        <button
          type="button"
          onClick={() => {
            handled.current = null;
            setCoupon(null);
          }}
          aria-label="Купон арилгах"
          className="rounded-full p-1 hover:bg-volt/10"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const c = code.trim().toUpperCase();
        if (!c) return;
        handled.current = null;
        setCoupon(c);
        setCode("");
      }}
    >
      <label className="flex-1">
        <span className="sr-only">Купон код</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Купон код"
          autoCapitalize="characters"
          className="h-10 w-full rounded-full border border-line bg-canvas px-4 text-sm uppercase outline-none placeholder:normal-case focus:border-volt"
        />
      </label>
      <Button type="submit" variant="ink" size="sm" className="h-10" disabled={!code.trim()}>
        Хэрэглэх
      </Button>
    </form>
  );
}

export default function CartPage() {
  usePageTitle("Сагс");
  const { cart, isLoading, isFetching, isGuest } = useCart();

  if (isLoading || !cart) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-10 lg:px-8">
        <Skeleton className="h-10 w-40" />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-5 py-24 text-center">
        <ShoppingBag className="size-10 text-muted" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-5 text-2xl font-semibold">Таны сагс хоосон байна</h1>
        <p className="mt-2 text-muted">Таалагдсан бараагаа сагсанд нэмээд эндээс захиалгаа хийнэ.</p>
        <Button asChild className="mt-8">
          <Link to="/">Дэлгүүр хэсэх</Link>
        </Button>
      </div>
    );
  }

  const freeProgress = Math.min(100, ((cart.freeShippingThreshold - cart.remainingForFreeShipping) / cart.freeShippingThreshold) * 100);
  const hasIssues = cart.items.some((i) => i.issue);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
      <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">
        Сагс <span className="text-muted">({cart.itemCount})</span>
      </h1>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
        <ul className={cn("divide-y divide-line border-y border-line transition-opacity", isFetching && "opacity-80")}>
          {cart.items.map((line) => (
            <Line key={line.variantId} line={line} />
          ))}
        </ul>

        <aside className="lg:sticky lg:top-32 lg:self-start" aria-label="Захиалгын дүн">
          <div className="rounded-xl bg-surface p-6">
            {cart.remainingForFreeShipping > 0 ? (
              <div className="mb-6">
                <p className="text-sm">
                  Үнэгүй хүргэлт хүртэл <b className="tabular-nums">{formatMNT(cart.remainingForFreeShipping)}</b> үлдлээ
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <div className="h-full rounded-full bg-volt transition-[width] duration-500" style={{ width: `${freeProgress}%` }} />
                </div>
              </div>
            ) : (
              <p className="mb-6 text-sm font-medium text-success">Таны захиалга үнэгүй хүргэгдэнэ</p>
            )}

            <dl className="space-y-3 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-muted">Барааны үнэ</dt>
                <dd className="tabular-nums">{formatMNT(cart.subtotal)}</dd>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Хөнгөлөлт</dt>
                  <dd className="tabular-nums">−{formatMNT(cart.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">
                  Хүргэлт
                  {cart.shippingEstimated && cart.shippingFee > 0 && <span className="block text-xs">Улаанбаатар; хаягаар тооцно</span>}
                </dt>
                <dd className="tabular-nums">{cart.shippingFee === 0 ? "Үнэгүй" : formatMNT(cart.shippingFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
                <dt>Нийт</dt>
                <dd className="tabular-nums">{formatMNT(cart.total)}</dd>
              </div>
            </dl>

            <div className="mt-5">
              <CouponForm />
            </div>

            {cart.canCheckout ? (
              <Button asChild size="lg" className="mt-6 w-full">
                <Link to={isGuest ? "/login?redirect=%2Fcheckout" : "/checkout"}>Захиалга өгөх</Link>
              </Button>
            ) : (
              <Button size="lg" className="mt-6 w-full" disabled>
                Захиалга өгөх
              </Button>
            )}
            <p className="mt-3 text-center text-xs leading-relaxed text-muted">
              {hasIssues
                ? "Сагсан дахь асуудалтай барааг засна уу."
                : isGuest
                  ? "Захиалга өгөхийн тулд нэвтэрнэ. Сагс тань хадгалагдана."
                  : "Дараагийн алхамд хаягаа сонгоод QPay-ээр төлнө."}
            </p>
          </div>
          <Link to="/" className="mt-4 block text-center text-sm font-medium text-volt hover:underline">
            Дэлгүүр үргэлжлүүлэх
          </Link>
        </aside>
      </div>
    </div>
  );
}
