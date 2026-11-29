import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ImageDto } from "@volt/shared";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { assetUrl, cn } from "@/lib/utils";

/**
 * Барааны зургийн gallery:
 *  - том дэлгэцэнд хулганаар хөтлөхөд 2.2x томруулна (zoom)
 *  - дарахад бүтэн дэлгэцийн lightbox (сумаар, гараар удирдана)
 *  - утсан дээр хуруугаар гүйлгэнэ
 */
export function Gallery({ images, name }: { images: ImageDto[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const count = images.length;

  // Өнгө солигдоход эхний зураг руу
  useEffect(() => {
    setIndex(0);
    scroller.current?.scrollTo({ left: 0 });
  }, [images]);

  const go = (i: number) => setIndex(((i % count) + count) % count);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1);
    if (e.key === "ArrowLeft") go(index - 1);
  };

  if (count === 0) return <div className="aspect-square rounded-3xl bg-surface" />;
  const current = images[index] ?? images[0]!;

  return (
    <div className="lg:sticky lg:top-32">
      {/* Утас: хуруугаар гүйлгэх */}
      <div
        ref={scroller}
        className="-mx-5 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {images.map((img, i) => (
          <button key={img.url} type="button" className="w-full shrink-0 snap-center px-5" onClick={() => { setIndex(i); setLightbox(true); }}>
            <span className="block aspect-square rounded-3xl bg-surface">
              <img src={assetUrl(img.url)} alt={img.alt} className="size-full object-contain p-[8%]" loading={i === 0 ? "eager" : "lazy"} />
            </span>
          </button>
        ))}
      </div>
      {count > 1 && (
        <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
          {images.map((img, i) => (
            <span key={img.url} className={cn("h-1.5 rounded-full bg-ink transition-all", i === index ? "w-4" : "w-1.5 opacity-25")} />
          ))}
        </div>
      )}

      {/* Том дэлгэц: zoom */}
      <div className="hidden md:block">
        <div
          role="button"
          tabIndex={0}
          aria-label={`${current.alt} — томруулж харах`}
          onClick={() => setLightbox(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setLightbox(true);
            else onKey(e);
          }}
          onPointerMove={onMove}
          onPointerLeave={() => setZoom(null)}
          className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl bg-surface"
        >
          <img
            src={assetUrl(current.url)}
            alt={current.alt}
            className="size-full object-contain p-[8%] transition-transform duration-200 ease-out"
            style={zoom ? { transform: "scale(2.2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
          <span className="pointer-events-none absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-canvas/85 px-3 py-1.5 text-xs font-medium opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100">
            <ZoomIn className="size-3.5" /> Дарж томруулах
          </span>
        </div>
        {count > 1 && (
          <ul className="mt-3 grid grid-cols-6 gap-2" aria-label="Зургууд">
            {images.map((img, i) => (
              <li key={img.url}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={img.alt}
                  aria-current={i === index}
                  className={cn(
                    "block aspect-square w-full overflow-hidden rounded-md bg-surface ring-offset-2 ring-offset-canvas transition",
                    i === index ? "ring-2 ring-ink" : "opacity-70 hover:opacity-100",
                  )}
                >
                  <img src={assetUrl(img.url)} alt="" className="size-full object-contain p-1.5" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Lightbox */}
      <DialogPrimitive.Root open={lightbox} onOpenChange={setLightbox}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-canvas data-[state=open]:animate-[fade-in_150ms_ease-out]" />
          <DialogPrimitive.Content className="fixed inset-0 z-50 flex flex-col outline-none" onKeyDown={onKey}>
            <DialogPrimitive.Title className="sr-only">{name}</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Зургийг томоор харах. Сумаар шилжинэ.</DialogPrimitive.Description>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-muted tabular-nums">
                {index + 1} / {count}
              </span>
              <DialogPrimitive.Close className="flex size-11 items-center justify-center rounded-full bg-surface hover:bg-surface-2" aria-label="Хаах">
                <X className="size-5" />
              </DialogPrimitive.Close>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4">
              <img src={assetUrl(current.url)} alt={current.alt} className="max-h-full max-w-full object-contain" />
              {count > 1 && (
                <>
                  <button type="button" onClick={() => go(index - 1)} aria-label="Өмнөх зураг" className="absolute left-4 flex size-12 items-center justify-center rounded-full bg-surface hover:bg-surface-2">
                    <ChevronLeft className="size-6" />
                  </button>
                  <button type="button" onClick={() => go(index + 1)} aria-label="Дараах зураг" className="absolute right-4 flex size-12 items-center justify-center rounded-full bg-surface hover:bg-surface-2">
                    <ChevronRight className="size-6" />
                  </button>
                </>
              )}
            </div>
            <ul className="flex justify-center gap-2 overflow-x-auto p-4">
              {images.map((img, i) => (
                <li key={img.url}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={img.alt}
                    className={cn("block size-16 rounded-md bg-surface p-1", i === index ? "ring-2 ring-ink" : "opacity-60")}
                  >
                    <img src={assetUrl(img.url)} alt="" className="size-full object-contain" />
                  </button>
                </li>
              ))}
            </ul>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
