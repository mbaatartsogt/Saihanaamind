import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { assetUrl } from "@/lib/utils";
import { MAX_COMPARE, useCompareStore } from "@/stores/compare";

/** Харьцуулахаар сонгосон бараанууд — дэлгэцийн доод хэсэгт */
export function CompareTray() {
  const { items, remove, clear } = useCompareStore();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const visible = items.length > 0 && pathname !== "/compare" && !pathname.startsWith("/checkout");

  return (
    <>
    {visible && <div className="h-24" aria-hidden />}
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Харьцуулах бараа"
          initial={reduce ? false : { y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? undefined : { y: 24, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-x-3 bottom-[76px] z-30 mx-auto max-w-2xl rounded-xl border border-line bg-canvas/95 p-3 shadow-2xl shadow-black/10 backdrop-blur md:bottom-5"
        >
          <div className="flex items-center gap-3">
            <ul className="flex flex-1 gap-2 overflow-x-auto">
              {items.map((i) => (
                <li key={i.id} className="relative shrink-0">
                  <Link to={`/products/${i.slug}`} className="flex size-12 items-center justify-center rounded-md bg-surface" title={i.name}>
                    {i.image && <img src={assetUrl(i.image)} alt={i.name} className="size-10 object-contain" />}
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(i.id)}
                    aria-label={`${i.name}-г хасах`}
                    className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-canvas"
                  >
                    <X className="size-3" />
                  </button>
                </li>
              ))}
              {Array.from({ length: MAX_COMPARE - items.length }, (_, i) => (
                <li key={`empty-${i}`} className="hidden size-12 shrink-0 rounded-md border border-dashed border-line sm:block" aria-hidden />
              ))}
            </ul>
            <button type="button" onClick={clear} className="hidden text-sm text-muted hover:text-ink sm:block">
              Цэвэрлэх
            </button>
            <Button asChild size="sm" disabled={items.length < 2}>
              <Link to="/compare" aria-disabled={items.length < 2}>
                Харьцуулах ({items.length})
              </Link>
            </Button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
    </>
  );
}
