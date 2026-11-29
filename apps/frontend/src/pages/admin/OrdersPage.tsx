import {
  formatDateTime,
  formatMNT,
  formatPhone,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PAYMENT_METHOD_INFO,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
} from "@volt/shared";
import { AlertTriangle } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { EmptyState, PageHeader, Panel, SearchInput, table } from "@/components/admin/ui";
import { Pagination } from "@/components/catalog/Pagination";
import { OrderStatusBadge } from "@/components/checkout/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrders, type OrderFilters } from "@/features/admin/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type Tab = "all" | OrderStatus | "attention";

export default function OrdersPage() {
  usePageTitle("Захиалга");
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("attention") === "true" ? "attention" : ((params.get("status") as OrderStatus | null) ?? "all");
  const filters: OrderFilters = {
    q: params.get("q") ?? undefined,
    status: tab !== "all" && tab !== "attention" ? tab : undefined,
    attention: tab === "attention" || undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    page: Number(params.get("page") ?? 1),
  };
  const set = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };
  const setTab = (t: Tab) =>
    set({ status: t === "all" || t === "attention" ? undefined : t, attention: t === "attention" ? "true" : undefined });

  const { data, isPending, isFetching } = useAdminOrders(filters);
  const hasFilters = !!(filters.q || filters.from || filters.to || tab !== "all");

  return (
    <>
      <PageHeader title="Захиалга" description={data ? `${data.total} захиалга` : undefined} />

      <div className="mb-3 flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Төлөв">
        {(["all", ...ORDER_STATUSES, "attention"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              tab === t ? "bg-ink text-canvas" : "text-muted hover:bg-canvas hover:text-ink",
              t === "attention" && tab !== t && "text-sale",
            )}
          >
            {t === "attention" && <AlertTriangle className="size-3.5" aria-hidden />}
            {t === "all" ? "Бүгд" : t === "attention" ? "Буцаан олголт" : ORDER_STATUS_LABELS[t]}
          </button>
        ))}
      </div>

      <Panel bodyClassName="p-0">
        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-[1fr_auto_auto]">
          <SearchInput value={filters.q ?? ""} onChange={(q) => set({ q })} placeholder="Дугаар, нэр, утас, имэйлээр хайх" />
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Эхлэх
            <Input type="date" className="h-10 w-auto text-sm" value={filters.from ?? ""} max={filters.to} onChange={(e) => set({ from: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Дуусах
            <Input type="date" className="h-10 w-auto text-sm" value={filters.to ?? ""} min={filters.from} onChange={(e) => set({ to: e.target.value })} />
          </label>
        </div>

        {isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <EmptyState
            title={tab === "attention" ? "Буцаан олгох төлбөр алга" : "Захиалга олдсонгүй"}
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={() => setParams({}, { replace: true })}>
                  Шүүлтүүр цэвэрлэх
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn(table.wrap, isFetching && "opacity-70")}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>Дугаар</th>
                  <th className={table.th}>Хэрэглэгч</th>
                  <th className={table.th}>Хот/аймаг</th>
                  <th className={table.th}>Төлөв</th>
                  <th className={table.th}>Төлбөр</th>
                  <th className={table.th}>Огноо</th>
                  <th className={cn(table.th, "text-right")}>Дүн</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr
                    key={o.id}
                    className={cn(table.row, "cursor-pointer", o.needsAttention && "bg-sale/5")}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a")) return;
                      navigate(`/admin/orders/${o.orderNumber}`);
                    }}
                  >
                    <td className={table.td}>
                      <Link to={`/admin/orders/${o.orderNumber}`} className="font-medium tabular-nums hover:underline">
                        {o.orderNumber}
                      </Link>
                      <span className="block text-xs text-muted">{o.itemCount} бараа</span>
                    </td>
                    <td className={table.td}>
                      {o.customerName}
                      <span className="block text-xs tabular-nums text-muted">{formatPhone(o.customerPhone)}</span>
                    </td>
                    <td className={cn(table.td, "text-muted")}>{o.city}</td>
                    <td className={table.td}>
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className={cn(table.td, "text-[13px]")}>
                      {o.needsAttention ? (
                        <span className="inline-flex items-center gap-1 font-medium text-sale">
                          <AlertTriangle className="size-3.5" aria-hidden /> Буцаан олгох
                        </span>
                      ) : (
                        <>
                          <span className="block">{PAYMENT_METHOD_INFO[o.paymentMethod].label}</span>
                          <span className="text-xs text-muted">{o.paymentStatus ? PAYMENT_STATUS_LABELS[o.paymentStatus] : "—"}</span>
                        </>
                      )}
                    </td>
                    <td className={cn(table.td, "whitespace-nowrap text-muted tabular-nums")}>{formatDateTime(o.createdAt)}</td>
                    <td className={cn(table.td, table.num, "font-medium")}>{formatMNT(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          onChange={(page) => {
            set({ page });
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </>
  );
}
