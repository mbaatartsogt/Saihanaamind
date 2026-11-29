import type { BannerDto } from "@volt/shared";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Fragment, useCallback, useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { assetUrl, cn } from "@/lib/utils";

const INTERVAL = 7000;
const DEFAULT_ACCENT = "#5b8cff";
const COUNTDOWN_MAX_DAYS = 30;

/** "Anker хямдрал — [[20%]] хүртэл" → [[...]] хэсгийг тодруулна */
function Headline({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\])/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[[") ? (
          <span key={i} className="text-[var(--accent)] [text-shadow:0_0_32px_color-mix(in_srgb,var(--accent)_55%,transparent)]">
            {p.slice(2, -2)}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export const plainTitle = (text: string) => text.replace(/\[\[([^\]]+)\]\]/g, "$1");

/** "11.27 – 12.03" */
function dateRange(start: string | null, end: string | null) {
  if (!end) return null;
  const f = (iso: string) => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")}`;
  };
  return start ? `${f(start)} – ${f(end)}` : `${f(end)} хүртэл`;
}

function useRemaining(endsAt: string | null) {
  const [now, setNow] = useState(() => Date.now());
  const end = endsAt ? new Date(endsAt).getTime() : 0;
  const active = !!endsAt && end > now && end - now < COUNTDOWN_MAX_DAYS * 86_400_000;
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  if (!active) return null;
  const s = Math.max(0, Math.floor((end - now) / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function Countdown({ endsAt }: { endsAt: string | null }) {
  const r = useRemaining(endsAt);
  if (!r) return null;
  const cells = [
    [r.d, "Өдөр"],
    [r.h, "Цаг"],
    [r.m, "Мин"],
    [r.s, "Сек"],
  ] as const;
  return (
    <div className="mt-5 flex items-center justify-center gap-1.5 sm:mt-6 sm:gap-2" role="timer">
      <span className="sr-only">
        Урамшуулал дуусахад {r.d} өдөр {r.h} цаг {r.m} минут үлдлээ
      </span>
      {cells.map(([value, label], i) => (
        <Fragment key={label}>
          {i > 0 && (
            <span className="pb-3 text-lg font-semibold text-white/60" aria-hidden>
              :
            </span>
          )}
          <span className="flex w-12 flex-col items-center rounded-[6px] bg-white py-1.5 text-[#0b0c10] shadow-[0_8px_24px_rgba(0,0,0,.35)] sm:w-14" aria-hidden>
            <span className="text-[20px] font-semibold leading-none tabular-nums sm:text-[24px]">{String(value).padStart(2, "0")}</span>
            <span className="mt-1 text-[10px] font-medium text-[#0b0c10]/60 sm:text-[11px]">{label}</span>
          </span>
        </Fragment>
      ))}
    </div>
  );
}

/**
 * Гэрлийн тайз: хоёр талын LED хана, тусгалтай шал, голын гэрэл.
 * Бүгд CSS — accent өнгөөр (banner бүр өөрийн өнгөтэй).
 */
function StageBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* голын гэрэл */}
      <div className="absolute inset-0 bg-[radial-gradient(75%_60%_at_50%_85%,color-mix(in_srgb,var(--accent)_70%,transparent)_0%,color-mix(in_srgb,var(--accent)_18%,transparent)_45%,transparent_75%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[55%] bg-[radial-gradient(35%_45%_at_50%_80%,color-mix(in_srgb,var(--accent)_55%,white)_0%,transparent_70%)] opacity-50 mix-blend-screen" />
      {/* LED хананууд (перспектив) */}
      <div className="absolute inset-y-0 left-0 w-1/2 [perspective:700px]">
        <div
          className="absolute inset-y-[4%] right-[6%] w-[90%] origin-right opacity-90 [transform:rotateY(58deg)]"
          style={{
            backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--accent) 65%, white) 1.5px, transparent 2.1px)",
            backgroundSize: "10px 10px",
            maskImage: "radial-gradient(95% 80% at 100% 65%, black 15%, transparent 80%)",
          }}
        />
      </div>
      <div className="absolute inset-y-0 right-0 w-1/2 [perspective:700px]">
        <div
          className="absolute inset-y-[4%] left-[6%] w-[90%] origin-left opacity-90 [transform:rotateY(-58deg)]"
          style={{
            backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--accent) 65%, white) 1.5px, transparent 2.1px)",
            backgroundSize: "10px 10px",
            maskImage: "radial-gradient(95% 80% at 0% 65%, black 15%, transparent 80%)",
          }}
        />
      </div>
      {/* шал: перспектив шугамууд */}
      <div className="absolute inset-x-0 bottom-0 h-[34%] [perspective:500px]">
        <div
          className="absolute inset-x-[-50%] bottom-0 h-[180%] origin-bottom [transform:rotateX(72deg)]"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in srgb, var(--accent) 35%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--accent) 22%, transparent) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
            maskImage: "radial-gradient(60% 90% at 50% 100%, black 20%, transparent 70%)",
          }}
        />
      </div>
      {/* хурдны гэрлийн зурвас */}
      <div className="absolute bottom-[9%] left-[-10%] h-px w-[45%] rotate-[-4deg] bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--accent)_70%,white)] to-transparent opacity-70" />
      <div className="absolute bottom-[6%] right-[-8%] h-px w-[40%] rotate-[5deg] bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--accent)_70%,white)] to-transparent opacity-60" />
      {/* ирмэгийн сүүдэр */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_55%,rgba(0,0,0,.75)_100%)]" />
    </div>
  );
}

function Slide({ b, reduce }: { b: BannerDto; reduce: boolean }) {
  const range = dateRange(b.startsAt, b.endsAt);
  const rise = (delay: number) =>
    reduce ? {} : { initial: { y: 18, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] as const } };

  return (
    <>
      {b.layout === "stage" ? (
        <>
          <StageBackdrop />
          {/* Бараа + шалан дээрх тусгал — өндрөөр нь хэмжиж, текстийн доор байрлуулна */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 bottom-[9%] top-[60%] flex justify-center sm:top-[54%] lg:top-[52%]"
            {...(reduce ? {} : { initial: { y: 40, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.9, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] } })}
          >
            <div className="relative h-full shrink-0">
              <img
                src={assetUrl(b.imageUrl)}
                alt=""
                className="relative z-10 block h-full w-auto max-w-none [filter:drop-shadow(0_24px_40px_rgba(0,0,0,.55))_drop-shadow(0_0_60px_color-mix(in_srgb,var(--accent)_40%,transparent))]"
              />
              <img
                src={assetUrl(b.imageUrl)}
                alt=""
                className="absolute left-0 top-full block h-full w-auto max-w-none -scale-y-100 opacity-25 blur-[1px] [mask-image:linear-gradient(to_top,black,transparent_25%)]"
              />
            </div>
          </motion.div>
        </>
      ) : (
        <>
          <picture>
            {b.mobileImageUrl && <source media="(max-width: 767px)" srcSet={assetUrl(b.mobileImageUrl)} />}
            <img src={assetUrl(b.imageUrl)} alt="" className="absolute inset-0 size-full object-cover" />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/15 to-transparent" aria-hidden />
        </>
      )}

      {/* Текст: дээд хэсэгт, голлуулсан */}
      <div className="relative z-20 mx-auto flex max-w-5xl flex-col items-center px-6 pt-9 text-center sm:pt-12 lg:pt-14">
        {range && (
          <motion.p {...rise(0)} className="text-[13px] font-semibold tracking-[0.02em] text-white/85 sm:text-[15px]">
            {range}
          </motion.p>
        )}
        <motion.h2
          {...rise(0.05)}
          className="mt-1.5 text-balance text-[32px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[48px] lg:text-[60px]"
        >
          <Headline text={b.title} />
        </motion.h2>
        {b.subtitle && (
          <motion.p {...rise(0.12)} className="mt-3 max-w-2xl text-balance text-[15px] leading-relaxed text-white/80 sm:text-[17px]">
            {b.subtitle}
          </motion.p>
        )}
        <motion.div {...rise(0.18)}>
          <Countdown endsAt={b.endsAt} />
        </motion.div>
        {b.linkUrl && (
          <motion.div {...rise(0.24)} className="mt-5 sm:mt-6">
            <Link
              to={b.linkUrl}
              className="inline-flex h-11 items-center rounded-[6px] bg-white px-7 text-[15px] font-semibold text-[#0b0c10] shadow-[0_10px_30px_rgba(0,0,0,.35)] transition-transform hover:-translate-y-0.5 focus-visible:outline-offset-4"
            >
              {b.buttonText || "Дэлгэрэнгүй"}
            </Link>
          </motion.div>
        )}
      </div>
    </>
  );
}

/**
 * Нүүр хуудасны hero: дэлгэцийн бүтэн өргөн, голлуулсан гарчиг, тоолуур, гэрлийн тайз дээрх бараа.
 * Автоматаар гүйхийг зогсоох товчтой, reduced-motion-ыг хүндэтгэнэ.
 */
export function HeroSlider({ banners, loading }: { banners?: BannerDto[]; loading?: boolean }) {
  const reduce = !!useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners?.length ?? 0;

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || reduce) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => clearInterval(t);
  }, [count, paused, reduce]);

  const height = "h-[600px] sm:h-[640px] lg:h-[clamp(620px,calc(100svh-120px),760px)]";

  if (loading || !banners) return <Skeleton className={cn("w-full rounded-none", height)} />;
  if (count === 0) return null;

  const b = banners[Math.min(index, count - 1)]!;
  const style = { "--accent": b.accent ?? DEFAULT_ACCENT } as CSSProperties;

  return (
    <section
      className={cn("relative isolate overflow-hidden bg-[#05060a] text-white", height)}
      style={style}
      aria-roledescription="carousel"
      aria-label="Онцлох урамшуулал"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={b.id}
          className="absolute inset-0"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={{ duration: 0.6 }}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} / ${count}: ${plainTitle(b.title)}`}
        >
          <Slide b={b} reduce={reduce} />
        </motion.div>
      </AnimatePresence>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Өмнөх"
            className="absolute left-4 top-1/2 z-30 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white backdrop-blur transition-colors hover:bg-white/15 md:flex lg:left-8"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Дараах"
            className="absolute right-4 top-1/2 z-30 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white backdrop-blur transition-colors hover:bg-white/15 md:flex lg:right-8"
          >
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-2 backdrop-blur">
              {banners.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${i + 1}-р слайд: ${plainTitle(x.title)}`}
                  aria-current={i === index}
                  className={cn("h-1.5 rounded-full bg-white transition-all", i === index ? "w-6" : "w-1.5 opacity-45 hover:opacity-80")}
                />
              ))}
            </div>
            {!reduce && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Автоматаар гүйлгэх" : "Зогсоох"}
                className="flex size-8 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur hover:bg-black/50"
              >
                {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
