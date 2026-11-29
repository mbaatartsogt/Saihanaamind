import { formatMNT } from "@volt/shared";
import { Loader2, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSuggest } from "@/features/catalog/hooks";
import { useDebounced } from "@/lib/useDebounced";
import { assetUrl, cn } from "@/lib/utils";

interface Option {
  key: string;
  href: string;
  label: string;
  hint?: string;
  image?: string;
  price?: number;
  group: "Бараа" | "Ангилал" | "Брэнд";
}

interface Props {
  className?: string;
  autoFocus?: boolean;
  /** Хайлт хийгдэх эсвэл сонголт хийгдэхэд (жишээ нь mobile dialog хаах) */
  onDone?: () => void;
  variant?: "header" | "page";
}

/** Autocomplete хайлт — ARIA combobox загвар, гараар бүрэн удирдана */
export function SearchBox({ className, autoFocus, onDone, variant = "header" }: Props) {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounced(q, 180);
  const { data, isFetching } = useSuggest(debounced);
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const options: Option[] = useMemo(() => {
    if (!data || debounced.trim().length < 2) return [];
    return [
      ...data.products.map((p) => ({
        key: `p-${p.id}`,
        href: `/products/${p.slug}`,
        label: p.name,
        hint: p.brand.name,
        image: p.image?.url,
        price: p.price,
        group: "Бараа" as const,
      })),
      ...data.categories.map((c) => ({ key: `c-${c.id}`, href: `/category/${c.slug}`, label: c.name, group: "Ангилал" as const })),
      ...data.brands.map((b) => ({ key: `b-${b.id}`, href: `/search?brand=${b.slug}`, label: b.name, group: "Брэнд" as const })),
    ];
  }, [data, debounced]);

  useEffect(() => setActive(-1), [options]);

  // Гадна дарвал хаана
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
    onDone?.();
  };

  const submit = () => {
    const term = q.trim();
    if (!term) return;
    go(`/search?q=${encodeURIComponent(term)}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = options[active];
      if (opt) go(opt.href);
      else submit();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showList = open && debounced.trim().length >= 2;
  let lastGroup = "";

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label="Бараа хайх"
          autoFocus={autoFocus}
          enterKeyHint="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Бараа, брэнд хайх"
          className={cn(
            "w-full rounded-full bg-surface pl-10 pr-10 text-[15px] text-ink placeholder:text-muted outline-none transition focus:bg-canvas focus:ring-2 focus:ring-volt/40 [&::-webkit-search-cancel-button]:hidden",
            variant === "header" ? "h-10" : "h-12",
          )}
        />
        {isFetching ? (
          <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />
        ) : q ? (
          <button
            type="button"
            onClick={() => setQ("")}
            className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-2"
            aria-label="Арилгах"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </form>

      {showList && (
        <div
          className={cn(
            "z-50 overflow-hidden rounded-lg border border-line bg-canvas shadow-xl shadow-black/5",
            variant === "header" ? "absolute inset-x-0 top-12" : "mt-3",
          )}
        >
          <ul id={listId} role="listbox" aria-label="Хайлтын санал" className="max-h-[70vh] overflow-y-auto p-1.5">
            {options.length === 0 && !isFetching && (
              <li className="px-3 py-6 text-center text-sm text-muted" role="presentation">
                "{debounced}" гэсэн бараа олдсонгүй
              </li>
            )}
            {options.map((opt, i) => {
              const header = opt.group !== lastGroup ? opt.group : null;
              lastGroup = opt.group;
              return (
                <li key={opt.key} role="presentation">
                  {header && <p className="px-3 pb-1 pt-2.5 text-xs font-medium text-muted">{header}</p>}
                  <div
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(opt.href)}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex cursor-pointer items-center gap-3 rounded-md px-3 py-2", active === i && "bg-surface")}
                  >
                    {opt.group === "Бараа" && (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-surface">
                        {opt.image && <img src={assetUrl(opt.image)} alt="" className="size-9 object-contain" />}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px]">{opt.label}</span>
                      {opt.hint && <span className="block text-xs text-muted">{opt.hint}</span>}
                    </span>
                    {opt.price !== undefined && <span className="shrink-0 text-sm font-medium tabular-nums">{formatMNT(opt.price)}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
          {q.trim() && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={submit}
              className="flex w-full items-center gap-2 border-t border-line px-4 py-3 text-left text-sm font-medium text-volt hover:bg-surface"
            >
              <Search className="size-4" /> "{q.trim()}" гэж бүх бараанаас хайх
            </button>
          )}
        </div>
      )}
    </div>
  );
}
