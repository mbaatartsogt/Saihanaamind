import { formatMNT, MAX_QTY_PER_ITEM, type ProductCard, type SpotlightBrand } from "@volt/shared";
import { AnimatePresence, motion, MotionConfig, useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play, Plus } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCartActions } from "@/features/cart/hooks";
import { getErrorMessage } from "@/lib/api";
import { assetUrl, cn } from "@/lib/utils";

/**
 * Брэндийн "тайзан дээрх эгнээ" — бараанууд гүнзгийрсэн тайзан дээр эгнэж зогсоно.
 *  - Голын бараа тод, хажуугийнх нь жижиг, бүдэг (гүнд зогсож буй мэт)
 *  - Өөрөө гүйнэ (доорх явцын мөрөөр), хулгана тайзан дээр байхад зогсоно
 *  - Голын бараан дээр дарахад "Иж бүрдэл" нээгдэнэ: тухайн бараа + тохирох 2 бараа,
 *    дугаартай цэгүүд, баруун талд жагсаалт, "Бүгдийг сагсанд нэмэх"
 *  - ← → товч, чирэх (утсанд), Esc — эгнээ рүү буцах
 */

const MAX_ITEMS = 8;
const STEP_MS = 4800;
const EASE = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Тухайн бараатай хамт авах 2 бараа: өөр ангиллаас 1, ижил ангиллаас 1 */
function companionsOf(products: ProductCard[], p: ProductCard): ProductCard[] {
  const others = products.filter((x) => x.id !== p.id);
  const rank = (x: ProductCard) => (x.quickAdd ? 0 : 1);
  const diff = others.filter((x) => x.category.id !== p.category.id).sort((a, b) => rank(a) - rank(b))[0];
  const same = others.filter((x) => x.category.id === p.category.id).sort((a, b) => rank(a) - rank(b))[0];
  const picked = [diff, same].filter((x): x is ProductCard => !!x);
  for (const x of others) if (picked.length < 2 && !picked.includes(x)) picked.push(x);
  return picked;
}

export function LineupStage({ spotlight }: { spotlight: SpotlightBrand }) {
  const { brand } = spotlight;
  const products = spotlight.products.slice(0, MAX_ITEMS);
  const n = products.length;
  const titleId = `lineup-${brand.slug}`;
  const all = `/search?brand=${brand.slug}&sort=popular`;

  const [active, setActive] = useState(0);
  const [look, setLook] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [hovering, setHovering] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.45 });
  const reduce = useReducedMotion();
  const auto = playing && !look && !hovering && inView && !reduce && n > 1;

  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);
  const closeLook = useCallback(() => setLook(false), []);

  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(() => go(active + 1), STEP_MS);
    return () => window.clearTimeout(t);
  }, [auto, active, go]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(active + 1);
    else if (e.key === "ArrowLeft") go(active - 1);
    else return;
    e.preventDefault();
  };

  if (n === 0) return null;
  const current = products[active]!;

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="relative overflow-hidden border-y border-line bg-surface text-ink"
      >
        {/* Студийн гэрэл: дээрээс тусах цайвар толбо, доор нь шал */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_50%_42%,var(--canvas),transparent_75%)] dark:bg-[radial-gradient(ellipse_55%_60%_at_50%_42%,rgba(255,255,255,0.07),transparent_75%)]"
        />

        <div className="relative mx-auto max-w-7xl px-5 pt-12 pb-8 lg:px-8 lg:pt-16">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <h2 id={titleId} className="text-[52px] font-semibold leading-none tracking-[-0.05em] sm:text-[72px]">
                {brand.name}
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
                {spotlight.categories.map((c) => c.name).join(", ")} — хурлын өрөөг бүрэн тоноглох{" "}
                {spotlight.productCount} бараа. Бараан дээр дарж, хамт авах иж бүрдлийг нь харна уу.
              </p>
            </div>
            <Button asChild size="lg" variant="ink" className="justify-self-start lg:mb-1">
              <Link to={all}>
                Бүх {brand.name} бараа <ArrowRight />
              </Link>
            </Button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {look ? (
              <LookView
                key={`look-${current.id}`}
                product={current}
                companions={companionsOf(products, current)}
                onClose={closeLook}
              />
            ) : (
              <motion.div
                key="lineup"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={{ duration: 0.35 }}
              >
                <Lineup
                  products={products}
                  active={active}
                  onGo={go}
                  onOpen={() => setLook(true)}
                  onHover={setHovering}
                />
                <ProgressBar
                  products={products}
                  active={active}
                  auto={auto}
                  playing={playing}
                  onGo={go}
                  onToggle={() => setPlaying((v) => !v)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </MotionConfig>
  );
}

function Lineup({
  products,
  active,
  onGo,
  onOpen,
  onHover,
}: {
  products: ProductCard[];
  active: number;
  onGo: (i: number) => void;
  onOpen: () => void;
  onHover: (v: boolean) => void;
}) {
  const n = products.length;
  const [ref, width] = useWidth<HTMLDivElement>();
  const wide = width >= 768;
  const itemW = wide ? Math.min(330, width * 0.3) : Math.min(260, width * 0.62);
  const spacing = wide ? Math.min(300, width * 0.21) : width * 0.36;
  const dragged = useRef(false);
  const current = products[active]!;

  return (
    <div className="mt-6">
      <motion.div
        ref={ref}
        className="relative h-[330px] touch-pan-y select-none sm:h-[400px] lg:h-[440px]"
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
        onPanStart={() => (dragged.current = true)}
        onPanEnd={(_, info) => {
          if (info.offset.x < -40) onGo(active + 1);
          else if (info.offset.x > 40) onGo(active - 1);
          window.setTimeout(() => (dragged.current = false), 0);
        }}
      >
        {width > 0 &&
          products.map((p, i) => {
            // Голоос хэдэн алхам зайтай вэ (тойрог хэлбэрээр)
            let d = (i - active + n) % n;
            if (d > n / 2) d -= n;
            const a = Math.abs(d);
            const visible = a <= (wide ? 3 : 1);
            const isActive = d === 0;
            return (
              <motion.button
                key={p.id}
                type="button"
                tabIndex={visible ? 0 : -1}
                aria-hidden={!visible}
                aria-label={isActive ? `${p.name} — иж бүрдлийг харах` : p.name}
                onClick={() => {
                  if (dragged.current) return;
                  if (isActive) onOpen();
                  else onGo(i);
                }}
                className="group absolute bottom-[6%] left-1/2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ width: itemW, marginLeft: -itemW / 2, zIndex: 20 - a, pointerEvents: visible ? "auto" : "none" }}
                initial={false}
                animate={{
                  x: d * spacing,
                  y: -a * (wide ? 26 : 18),
                  scale: Math.max(0.42, 1 - a * 0.2),
                  opacity: visible ? (isActive ? 1 : Math.max(0.3, 0.78 - (a - 1) * 0.2)) : 0,
                  filter: `blur(${isActive ? 0 : 1.5 + a * 1.6}px)`,
                }}
                transition={{ duration: 0.9, ease: EASE }}
              >
                <span className="relative block">
                  <img
                    src={assetUrl(p.image?.url)}
                    alt=""
                    draggable={false}
                    loading="lazy"
                    className="relative aspect-square w-full object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,0.18)] transition-transform duration-500 ease-out group-hover:-translate-y-1.5 dark:drop-shadow-[0_0_28px_rgba(255,255,255,0.08)]"
                  />
                  {isActive && (
                    <motion.span
                      aria-hidden
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.5, duration: 0.35 }}
                      className="absolute right-[12%] top-[22%] grid size-9 place-items-center rounded-full bg-ink text-canvas shadow-lg ring-4 ring-ink/10 transition-transform group-hover:scale-110"
                    >
                      <Plus className="size-4" />
                    </motion.span>
                  )}
                </span>
              </motion.button>
            );
          })}
      </motion.div>

      {/* Голын барааны нэр, үнэ */}
      <div className="relative mt-1 flex min-h-[64px] justify-center text-center" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
          >
            <p className="text-[17px] font-semibold tracking-tight">{current.name}</p>
            <p className="mt-1 text-[15px] text-muted tabular-nums">{formatMNT(current.price)}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function ProgressBar({
  products,
  active,
  auto,
  playing,
  onGo,
  onToggle,
}: {
  products: ProductCard[];
  active: number;
  auto: boolean;
  playing: boolean;
  onGo: (i: number) => void;
  onToggle: () => void;
}) {
  return (
    <div className="mt-6 flex items-start gap-5">
      <ol className="flex min-w-0 flex-1 gap-1.5">
        {products.map((p, i) => {
          const isActive = i === active;
          return (
            <li key={p.id} className={cn("min-w-0 transition-[flex-grow] duration-500", isActive ? "flex-[3]" : "flex-1")}>
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-label={`${pad(i + 1)}: ${p.name}`}
                aria-current={isActive ? "true" : undefined}
                className="group block w-full py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="relative block h-[2px] overflow-hidden rounded-full bg-ink/12 dark:bg-white/15">
                  {isActive && (
                    <motion.span
                      key={`${active}-${auto}`}
                      className="absolute inset-0 origin-left bg-ink"
                      initial={{ scaleX: auto ? 0 : 1 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: auto ? STEP_MS / 1000 : 0, ease: "linear" }}
                    />
                  )}
                  {i < active && <span className="absolute inset-0 bg-ink/35" />}
                </span>
                <span
                  className={cn(
                    "mt-2 block truncate text-[12px] tabular-nums transition-colors",
                    isActive ? "font-medium text-ink" : "text-muted group-hover:text-ink",
                  )}
                >
                  {pad(i + 1)}
                  {isActive && <span className="ml-2 hidden sm:inline">{p.category.name}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onToggle}
          aria-label={playing ? "Зогсоох" : "Үргэлжлүүлэх"}
          className="grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-ring outline-none"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <button
          type="button"
          onClick={() => onGo(active + 1)}
          aria-label="Дараагийн бараа"
          className="grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-ring outline-none"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Иж бүрдэл: тайзан дээр 3 бараа, дугаартай цэг, баруун талд жагсаалт */
function LookView({
  product,
  companions,
  onClose,
}: {
  product: ProductCard;
  companions: ProductCard[];
  onClose: () => void;
}) {
  const items = [product, ...companions];
  const [picked, setPicked] = useState<number | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const total = items.reduce((s, p) => s + p.price, 0);

  useEffect(() => {
    regionRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pick = (i: number) => {
    setPicked(i);
    rowRefs.current[i]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  // Тайзан дээрх байрлал: гол бараа том, хамтрагчид ард нь
  const spots = [
    { left: "0%", bottom: "6%", width: "54%", z: 3 },
    { left: "50%", bottom: "22%", width: "28%", z: 2 },
    { left: "72%", bottom: "8%", width: "28%", z: 3 },
  ];

  return (
    <motion.div
      ref={regionRef}
      tabIndex={-1}
      role="region"
      aria-label={`${product.name} — иж бүрдэл`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      className="mt-6 grid gap-6 outline-none lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10"
    >
      <div className="relative h-[270px] sm:h-[420px] lg:h-[500px]">
        <button
          type="button"
          onClick={onClose}
          className="absolute left-0 top-0 z-10 inline-flex h-9 items-center gap-2 rounded-full border border-line bg-canvas/70 px-4 text-sm font-medium backdrop-blur transition-colors hover:bg-canvas focus-visible:ring-2 focus-visible:ring-ring outline-none"
        >
          <ArrowLeft className="size-4" /> Бүх бараа
        </button>

        {items.map((p, i) => {
          const s = spots[i]!;
          return (
            <motion.div
              key={p.id}
              className="absolute"
              style={{ left: s.left, bottom: s.bottom, width: s.width, zIndex: s.z }}
              initial={{ opacity: 0, x: i === 0 ? 0 : 40, scale: i === 0 ? 0.88 : 0.9, filter: "blur(6px)" }}
              animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.7, delay: i * 0.12, ease: EASE }}
            >
              <div className="relative">
                <img
                  src={assetUrl(p.image?.url)}
                  alt=""
                  draggable={false}
                  className="relative aspect-square w-full object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,0.18)] dark:drop-shadow-[0_0_28px_rgba(255,255,255,0.08)]"
                />
                <motion.button
                  type="button"
                  onClick={() => pick(i)}
                  aria-label={`${i + 1}: ${p.name}`}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.12, duration: 0.3 }}
                  className={cn(
                    "absolute left-1/2 top-[38%] grid size-8 -translate-x-1/2 place-items-center rounded-full text-[13px] font-semibold tabular-nums shadow-lg ring-4 transition-colors outline-none focus-visible:ring-ring",
                    picked === i ? "bg-volt text-volt-ink ring-volt/25" : "bg-canvas text-ink ring-ink/10 hover:bg-ink hover:text-canvas",
                  )}
                >
                  {i + 1}
                </motion.button>
              </div>
            </motion.div>
          );
        })}
        <p className="absolute bottom-0 left-0 text-[13px] text-muted">Цэг дээр дарж бараагаа харна уу</p>
      </div>

      <motion.aside
        initial={{ opacity: 0, x: 32 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, delay: 0.15, ease: EASE }}
        className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-canvas shadow-[0_24px_48px_-28px_rgba(0,0,0,0.35)]"
      >
        <div className="border-b border-line px-5 pt-5 pb-4">
          <h3 className="text-[19px] font-semibold tracking-tight">Хамт авах иж бүрдэл</h3>
          <p className="mt-1 text-sm text-muted">{product.name}-д тохирох {companions.length} бараа</p>
        </div>
        <ul className="flex-1 divide-y divide-line">
          {items.map((p, i) => (
            <li
              key={p.id}
              ref={(el) => {
                rowRefs.current[i] = el;
              }}
              className={cn("flex items-center gap-3 px-5 py-3.5 transition-colors", picked === i && "bg-volt-soft")}
            >
              <span className="relative grid size-16 shrink-0 place-items-center rounded-xl bg-surface">
                <img src={assetUrl(p.image?.url)} alt="" className="size-14 object-contain" loading="lazy" />
                <span className="absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[11px] font-semibold text-canvas tabular-nums">
                  {i + 1}
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] text-muted">{p.category.name}</p>
                <Link to={`/product/${p.slug}`} className="line-clamp-2 text-[14px] font-medium leading-snug hover:underline">
                  {p.name}
                </Link>
                <p className="mt-0.5 text-[14px] tabular-nums">{formatMNT(p.price)}</p>
              </div>
              <RowAdd product={p} />
            </li>
          ))}
        </ul>
        <div className="border-t border-line px-5 pt-4 pb-5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted">Нийт {items.length} бараа</span>
            <span className="text-[19px] font-semibold tabular-nums">{formatMNT(total)}</span>
          </div>
          <AddAll items={items} />
        </div>
      </motion.aside>
    </motion.div>
  );
}

function RowAdd({ product }: { product: ProductCard }) {
  const { add } = useCartActions();
  const quick = product.quickAdd;
  if (!quick) {
    return (
      <Link
        to={`/product/${product.slug}`}
        className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[13px] font-medium transition-colors hover:bg-surface"
      >
        Сонгох
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-label={`${product.name} — сагсанд нэмэх`}
      disabled={add.isPending}
      onClick={() =>
        add.mutate(
          { variantId: quick.variantId, quantity: 1, maxQuantity: Math.min(quick.stock, MAX_QTY_PER_ITEM) },
          {
            onSuccess: () => toast.success("Сагсанд нэмэгдлээ", { description: product.name }),
            onError: (err) => toast.error(getErrorMessage(err)),
          },
        )
      }
      className="grid size-9 shrink-0 place-items-center rounded-full border border-line transition-colors outline-none hover:bg-ink hover:text-canvas focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      <Plus className="size-4" />
    </button>
  );
}

function AddAll({ items }: { items: ProductCard[] }) {
  const { add } = useCartActions();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const addable = items.filter((p) => p.quickAdd);
  const missing = items.length - addable.length;

  const run = async () => {
    setBusy(true);
    let ok = 0;
    for (const p of addable) {
      const q = p.quickAdd!;
      try {
        await add.mutateAsync({ variantId: q.variantId, quantity: 1, maxQuantity: Math.min(q.stock, MAX_QTY_PER_ITEM) });
        ok++;
      } catch (err) {
        toast.error(getErrorMessage(err), { description: p.name });
      }
    }
    setBusy(false);
    if (ok > 0)
      toast.success(`${ok} бараа сагсанд нэмэгдлээ`, { action: { label: "Сагс харах", onClick: () => navigate("/cart") } });
  };

  if (addable.length === 0) return null;
  return (
    <>
      <Button size="lg" variant="ink" className="mt-4 w-full" loading={busy} onClick={run}>
        <Plus /> {missing ? `${addable.length} барааг сагсанд нэмэх` : "Бүгдийг сагсанд нэмэх"}
      </Button>
      {missing > 0 && (
        <p className="mt-2 text-center text-[12px] text-muted">Сонголттой барааг «Сонгох» дээр дарж нэмнэ</p>
      )}
    </>
  );
}
