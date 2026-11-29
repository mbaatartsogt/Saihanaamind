import { formatMNT, MAX_QTY_PER_ITEM, type ProductCard, type SpotlightBrand } from "@volt/shared";
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { RatingSummary } from "@/components/product/Rating";
import { Button } from "@/components/ui/button";
import { useCartActions } from "@/features/cart/hooks";
import { getErrorMessage } from "@/lib/api";
import { assetUrl, cn } from "@/lib/utils";

/**
 * Брэндийн "тавиурт хана" — бараанууд шилэн тавиур дээр жагсана.
 *  - Хулганаа аваачихад тавиурын доор улбар шар гэрэл асна
 *  - Дарахад тухайн бараа томорч (shared layout), нэр, үнэ, товчнууд гарна
 *  - ← → товч / гараар дараагийн бараа, Esc — ханан руу буцах
 */

const SHELF_COUNT = 10;
const EASE = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Тавиур: зузаан шилэн хавтан (дээд гадаргуу + ногоовтор ирмэг), ханан дахь бэхэлгээ,
 * доороо цэнхэр LED. Асахад LED дээш/доош цэнхэр гэрэл цацна.
 */
function Shelf({ id, lit, big }: { id: string; lit: boolean; big?: boolean }) {
  return (
    <motion.div layoutId={`shelf-${id}`} className="relative" transition={{ duration: 0.55, ease: EASE }}>
      {/* LED-ийн дээш цацах гэрэл (бараа, хананд тусна) */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[50%] mix-blend-screen blur-2xl transition-opacity duration-500",
          "bg-[radial-gradient(closest-side,rgba(130,215,255,1),rgba(56,160,255,0.65)_45%,transparent)]",
          big ? "bottom-1 h-32 w-[110%]" : "bottom-0.5 h-20 w-[110%]",
          lit ? "opacity-100" : "opacity-0",
        )}
      />
      {/* Шилний дээд гадаргуу (харах өнцгөөс нимгэн) */}
      <span
        aria-hidden
        className={cn(
          "relative block rounded-t-[2px] bg-gradient-to-b from-white/[0.07] to-white/[0.2] [clip-path:polygon(1.2%_0,98.8%_0,100%_100%,0_100%)]",
          big ? "h-2.5" : "h-1.5",
          lit && "from-[#8fd8ff]/25 to-[#bfeaff]/45",
        )}
      >
        {/* Арын ирмэгийн тусгал */}
        <span className="absolute inset-x-[1.5%] top-0 h-px bg-white/30" />
      </span>
      {/* Шилний урд ирмэг: шил зузаандаа ногоовтор харагддаг */}
      <span
        aria-hidden
        className={cn(
          "relative block rounded-b-[2px] border-t border-white/60 bg-gradient-to-b from-[#c9e6df]/55 via-[#88b3ab]/40 to-[#5d7f79]/45 transition-[box-shadow,background-color] duration-500",
          big ? "h-[7px]" : "h-[5px]",
          lit && "border-[#d6f4ff] from-[#c8f0ff]/90 via-[#6fcfff]/70 to-[#2e9bff]/60 shadow-[0_0_14px_2px_rgba(80,190,255,0.75),0_0_42px_6px_rgba(56,150,255,0.35)]",
        )}
      />
      {/* LED-ийн доош цацах гэрэл */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-[6%] top-full h-10 rounded-[50%] blur-xl transition-opacity duration-500",
          "bg-[radial-gradient(closest-side,rgba(70,175,255,0.6),transparent)]",
          lit ? "opacity-100" : "opacity-0",
        )}
      />
      {/* Хананд тусах сүүдэр (гэрэл дээрээс тусна) */}
      <span aria-hidden className="pointer-events-none absolute inset-x-[4%] top-[calc(100%+6px)] h-4 rounded-[50%] bg-black/35 blur-[7px]" />
    </motion.div>
  );
}

function WallItem({ product, index, onOpen }: { product: ProductCard; index: number; onOpen: (i: number) => void }) {
  const [hover, setHover] = useState(false);
  return (
    <li className="flex">
      <button
        type="button"
        onClick={() => onOpen(index)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-label={`${product.name} — дэлгэрэнгүй`}
        data-wall-item={index}
        className="group flex w-full flex-col justify-end rounded-xl px-2 pt-2 outline-none focus-visible:ring-2 focus-visible:ring-[#7fd0ff]/80"
      >
        <motion.img
          layoutId={`img-${product.id}`}
          transition={{ duration: 0.55, ease: EASE }}
          src={assetUrl(product.image?.url)}
          alt=""
          loading="lazy"
          draggable={false}
          className={cn(
            "relative z-[1] mx-auto -mb-[13%] aspect-square w-full scale-[1.08] object-contain origin-bottom drop-shadow-[0_14px_14px_rgba(0,0,0,0.35)] transition-transform duration-300 ease-out",
          )}
        />
        <Shelf id={product.id} lit={hover} />
      </button>
    </li>
  );
}

function QuickAdd({ product }: { product: ProductCard }) {
  const { add } = useCartActions();
  const navigate = useNavigate();
  const quick = product.quickAdd;
  if (!quick) return null;
  return (
    <Button
      size="lg"
      className="w-full bg-white text-[#15171c] hover:bg-white/90"
      loading={add.isPending}
      onClick={() =>
        add.mutate(
          { variantId: quick.variantId, quantity: 1, maxQuantity: Math.min(quick.stock, MAX_QTY_PER_ITEM) },
          {
            onSuccess: () =>
              toast.success("Сагсанд нэмэгдлээ", { description: product.name, action: { label: "Сагс харах", onClick: () => navigate("/cart") } }),
            onError: (err) => toast.error(getErrorMessage(err)),
          },
        )
      }
    >
      <Plus /> Сагсанд нэмэх
    </Button>
  );
}

function Focused({
  products,
  index,
  dir,
  onClose,
  onGo,
}: {
  products: ProductCard[];
  index: number;
  dir: number;
  onClose: () => void;
  onGo: (i: number) => void;
}) {
  const p = products[index]!;
  const prev = products[(index - 1 + products.length) % products.length]!;
  const next = products[(index + 1) % products.length]!;
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    regionRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={regionRef}
      tabIndex={-1}
      role="region"
      aria-roledescription="бараа томруулсан харагдац"
      aria-label={p.name}
      className="relative grid min-h-[620px] outline-none lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_280px] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-12"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        if (e.key === "ArrowRight") onGo(index + 1);
        if (e.key === "ArrowLeft") onGo(index - 1);
      }}
    >
      {/* Нэр, дугаар */}
      <div className="relative z-[2] lg:absolute lg:left-0 lg:top-0 lg:max-w-[46%]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <p className="text-[13px] font-medium tabular-nums text-white/55">
              {pad(index + 1)} / {pad(products.length)}
            </p>
            <h3 className="mt-1 max-w-2xl text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:text-[34px]">
              {p.name}
            </h3>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Бараа том тавиур дээр + хажуугийн бараанууд ирмэгээр */}
      <div className="relative flex min-h-[340px] items-end justify-center pb-2 lg:col-start-1 lg:row-start-1 lg:min-h-0">
        <button
          type="button"
          onClick={() => onGo(index - 1)}
          aria-label={`Өмнөх: ${prev.name}`}
          className="absolute bottom-4 left-0 hidden w-28 opacity-35 transition-opacity hover:opacity-80 md:block"
        >
          <img src={assetUrl(prev.image?.url)} alt="" className="aspect-square w-full object-contain" />
        </button>
        <button
          type="button"
          onClick={() => onGo(index + 1)}
          aria-label={`Дараах: ${next.name}`}
          className="absolute bottom-4 right-0 hidden w-28 opacity-35 transition-opacity hover:opacity-80 md:block"
        >
          <img src={assetUrl(next.image?.url)} alt="" className="aspect-square w-full object-contain" />
        </button>

        <div className="relative w-[min(78%,440px)]">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.img
              key={p.id}
              layoutId={`img-${p.id}`}
              custom={dir}
              initial={{ x: dir * 120, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: dir * -120, opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              src={assetUrl(p.image?.url)}
              alt={p.image?.alt ?? p.name}
              draggable={false}
              className="relative z-[1] mx-auto -mb-[12.5%] aspect-square w-full object-contain drop-shadow-[0_28px_26px_rgba(0,0,0,0.45)]"
            />
          </AnimatePresence>
          <Shelf id={p.id} lit big />
        </div>
      </div>

      {/* Баруун багана: үнэ, товч */}
      <aside className="relative z-[2] mt-10 space-y-5 text-white lg:col-start-2 lg:row-start-1 lg:mt-0 lg:self-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="space-y-5">
            {p.colors.length > 0 && (
              <div>
                <p className="text-[12.5px] text-white/55">Өнгө</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.colors.map((c) => (
                    <span key={c.name} title={c.name} className="size-5 rounded-full border border-white/25" style={{ backgroundColor: c.hex ?? undefined }} />
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="text-[12.5px] text-white/55">Үнэ</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[24px] font-semibold tabular-nums tracking-[-0.02em]">
                {formatMNT(p.price)}
                {p.hasPriceRange && <span className="text-[13px] font-normal text-white/55">-аас</span>}
                {p.compareAtPrice && <span className="text-[14px] font-normal text-white/45 line-through">{formatMNT(p.compareAtPrice)}</span>}
              </p>
              {p.reviewCount > 0 && <RatingSummary value={p.avgRating} count={p.reviewCount} className="mt-1.5 text-white/70" />}
            </div>
            <div className="space-y-2">
              <QuickAdd product={p} />
              <Button asChild size="lg" variant="outline" className="w-full border-white/25 bg-transparent text-white hover:bg-white/10">
                <Link to={`/products/${p.slug}`}>
                  Дэлгэрэнгүй <ArrowRight />
                </Link>
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </aside>

      {/* Доод мөр */}
      <div className="relative z-[2] mt-8 flex items-center justify-between gap-3 lg:col-span-2 lg:row-start-2 lg:mt-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-white/10"
        >
          <ArrowLeft className="size-4" /> Бүх бараа
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onGo(index - 1)}
            aria-label="Өмнөх бараа"
            className="flex size-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => onGo(index + 1)}
            aria-label="Дараах бараа"
            className="flex size-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
        <p className="hidden text-[13px] text-white/45 sm:block">← → товчоор шилжинэ, Esc — буцах</p>
      </div>
    </div>
  );
}

export function ShelfWall({ spotlight }: { spotlight: SpotlightBrand }) {
  const { brand } = spotlight;
  const products = spotlight.products.filter((p) => p.image).slice(0, SHELF_COUNT);
  const [active, setActive] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const sectionRef = useRef<HTMLElement>(null);
  const lastOpened = useRef<number | null>(null);
  const titleId = `wall-${brand.slug}`;
  const all = `/search?brand=${brand.slug}&sort=popular`;

  const open = (i: number) => {
    lastOpened.current = i;
    setDir(1);
    setActive(i);
  };
  const go = useCallback(
    (i: number) => {
      const n = products.length;
      setDir(i > (active ?? 0) ? 1 : -1);
      setActive(((i % n) + n) % n);
    },
    [active, products.length],
  );
  const close = () => setActive(null);

  // Хаахад тухайн барааны товч руу focus буцаана
  useEffect(() => {
    if (active === null && lastOpened.current !== null) {
      const el = sectionRef.current?.querySelector<HTMLButtonElement>(`[data-wall-item="${lastOpened.current}"]`);
      el?.focus({ preventScroll: true });
    }
  }, [active]);

  if (products.length < 4) return null;

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-labelledby={titleId}
        className="relative overflow-hidden bg-[#48464a] bg-[url('/textures/concrete.jpg')] bg-[length:768px_768px] text-white"
      >
        {/* Микроцемент хана: дээрээс тусах гэрэл, ирмэгийн сүүдэр */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_28%,rgba(255,250,245,0.16),transparent_70%)] mix-blend-soft-light"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_85%_at_50%_40%,transparent_45%,rgba(10,10,12,0.55)_100%)]"
        />
        <div className="relative mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-12">
          {/* Дээд мөр */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[56px]">
                {brand.name}
              </h2>
              <p className="mt-2 text-[15px] text-white/65">
                {spotlight.categories
                  .slice(0, 3)
                  .map((c) => c.name)
                  .join(", ")}{" "}
                — албан ёсны баталгаатай {spotlight.productCount} бараа
              </p>
            </div>
            <Link
              to={all}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[14px] font-medium text-[#15171c] transition-colors hover:bg-white/90"
            >
              Бүх {brand.name} бараа <ArrowRight className="size-4" />
            </Link>
          </div>

          <LayoutGroup id={`wall-${brand.slug}`}>
            <div className="relative mt-8 lg:h-[540px]">
              {active === null ? (
                <>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6 lg:gap-y-14">
                    {products.map((p, i) => (
                      <WallItem key={p.id} product={p} index={i} onOpen={open} />
                    ))}
                  </ul>
                </>
              ) : (
                <Focused products={products} index={active} dir={dir} onClose={close} onGo={go} />
              )}
            </div>
          </LayoutGroup>
        </div>
      </section>
    </MotionConfig>
  );
}
