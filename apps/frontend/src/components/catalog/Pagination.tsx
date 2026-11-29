import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function pages(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current, current - 1, current + 1]);
  const list = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1]! > 1) out.push("…");
    out.push(n);
  });
  return out;
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const btn = "flex size-10 items-center justify-center rounded-full text-[15px] transition-colors";
  return (
    <nav aria-label="Хуудаслалт" className="mt-12 flex items-center justify-center gap-1">
      <button type="button" className={cn(btn, "hover:bg-surface disabled:opacity-30")} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Өмнөх хуудас">
        <ChevronLeft className="size-5" />
      </button>
      {pages(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="w-6 text-center text-muted" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(btn, "tabular-nums", p === page ? "bg-ink font-medium text-canvas" : "hover:bg-surface")}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className={cn(btn, "hover:bg-surface disabled:opacity-30")} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Дараах хуудас">
        <ChevronRight className="size-5" />
      </button>
    </nav>
  );
}
