import { formatDateTime, REVIEW_STATUS_LABELS, type AdminReviewRow, type ReviewStatus } from "@volt/shared";
import { BadgeCheck, Check, Star, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, PageHeader, Panel, SearchInput } from "@/components/admin/ui";
import { Pagination } from "@/components/catalog/Pagination";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminReviews, useModerateReview } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

const TABS: (ReviewStatus | "ALL")[] = ["PENDING", "APPROVED", "REJECTED", "ALL"];

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} од`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={cn("size-3.5", i < value ? "fill-amber-400 text-amber-400" : "text-line")} aria-hidden />
      ))}
    </span>
  );
}

function ReviewItem({ r, onDelete }: { r: AdminReviewRow; onDelete: (r: AdminReviewRow) => void }) {
  const moderate = useModerateReview();
  const set = (status: ReviewStatus) =>
    moderate.mutate(
      { id: r.id, status },
      {
        onSuccess: () => toast.success(status === "APPROVED" ? "Батлагдлаа — бараан дээр харагдана" : "Татгалзлаа"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  return (
    <li className="border-b border-line/70 px-5 py-4 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Stars value={r.rating} />
            <span className="font-medium">{r.user.name}</span>
            {r.isVerifiedPurchase && (
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <BadgeCheck className="size-3.5" aria-hidden /> Худалдан авсан
              </span>
            )}
            <span className="text-xs tabular-nums text-muted">{formatDateTime(r.createdAt)}</span>
          </div>
          <Link to={`/products/${r.product.slug}`} target="_blank" className="mt-1 block truncate text-[13px] text-volt hover:underline">
            {r.product.name}
          </Link>
          {r.title && <p className="mt-2 font-medium">{r.title}</p>}
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{r.comment}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {r.status !== "APPROVED" && (
            <Button size="sm" variant="ink" className="h-8" loading={moderate.isPending && moderate.variables?.status === "APPROVED"} onClick={() => set("APPROVED")}>
              <Check /> Батлах
            </Button>
          )}
          {r.status !== "REJECTED" && (
            <Button size="sm" variant="outline" className="h-8" loading={moderate.isPending && moderate.variables?.status === "REJECTED"} onClick={() => set("REJECTED")}>
              <X /> Татгалзах
            </Button>
          )}
          <Button size="icon" variant="ghost" className="size-8 text-sale" onClick={() => onDelete(r)} aria-label="Сэтгэгдэл устгах">
            <Trash2 />
          </Button>
        </div>
      </div>
    </li>
  );
}

export default function ReviewsPage() {
  usePageTitle("Сэтгэгдэл");
  const [params, setParams] = useSearchParams();
  const tab = (params.get("status") as ReviewStatus | null) ?? "ALL";
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? 1);
  const { data, isPending, isFetching } = useAdminReviews({ status: tab === "ALL" ? undefined : tab, q: q || undefined, page });
  const moderate = useModerateReview();
  const [toDelete, setToDelete] = useState<AdminReviewRow | null>(null);

  const set = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader title="Сэтгэгдэл" description="Батлагдсан сэтгэгдэл л бараан дээр харагдаж, үнэлгээнд тооцогдоно" />
      <div className="mb-3 flex gap-1 overflow-x-auto" role="tablist" aria-label="Төлөв">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => set({ status: t === "ALL" ? undefined : t })}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              tab === t ? "bg-ink text-canvas" : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {t === "ALL" ? "Бүгд" : REVIEW_STATUS_LABELS[t]}
          </button>
        ))}
      </div>
      <Panel bodyClassName="p-0">
        <div className="border-b border-line p-3">
          <SearchInput value={q} onChange={(v) => set({ q: v || undefined })} placeholder="Сэтгэгдэл, бараа, хэрэглэгчээр хайх" className="max-w-md" />
        </div>
        {isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <EmptyState title={tab === "PENDING" ? "Батлах сэтгэгдэл алга" : "Сэтгэгдэл олдсонгүй"} />
        ) : (
          <ul className={cn(isFetching && "opacity-70")}>
            {data.items.map((r) => (
              <ReviewItem key={r.id} r={r} onDelete={setToDelete} />
            ))}
          </ul>
        )}
      </Panel>
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => set({ page: String(p) })} />}
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Сэтгэгдэл устгах уу?"
        description="Устгасан сэтгэгдлийг сэргээх боломжгүй. Нуух бол татгалзахад хангалттай."
        loading={moderate.isPending}
        onConfirm={() =>
          toDelete &&
          moderate.mutate(
            { id: toDelete.id, status: "DELETE" },
            {
              onSuccess: () => toast.success("Устгагдлаа"),
              onError: (err) => toast.error(getErrorMessage(err)),
              onSettled: () => setToDelete(null),
            },
          )
        }
      />
    </>
  );
}
