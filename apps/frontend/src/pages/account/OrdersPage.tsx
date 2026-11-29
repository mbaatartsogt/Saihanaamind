import { formatDateTime, formatMNT } from "@volt/shared";
import { ChevronRight, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { OrderStatusBadge } from "@/components/checkout/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders } from "@/features/orders/hooks";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl } from "@/lib/utils";

export default function OrdersPage() {
  usePageTitle("Миний захиалгууд");
  const { data, isPending } = useOrders();

  return (
    <div>
      <h2 className="text-lg font-semibold">Захиалгын түүх</h2>
      <div className="mt-6">
        {isPending ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : data && data.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg bg-surface px-6 py-14 text-center">
            <Package className="size-8 text-muted" aria-hidden />
            <p className="mt-4 font-semibold">Захиалга алга</p>
            <p className="mt-1 text-sm text-muted">Таны хийсэн захиалгууд энд харагдана.</p>
            <Button asChild className="mt-6">
              <Link to="/">Дэлгүүр хэсэх</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {data?.map((o) => (
              <li key={o.orderNumber}>
                <Link
                  to={`/account/orders/${o.orderNumber}`}
                  className="flex items-center gap-4 rounded-lg border border-line p-4 transition-colors hover:border-muted/50 hover:bg-surface/50"
                >
                  <div className="flex -space-x-3">
                    {o.images.slice(0, 3).map((src, i) => (
                      <span key={i} className="flex size-14 items-center justify-center rounded-md border-2 border-canvas bg-surface">
                        <img src={assetUrl(src)} alt="" className="size-10 object-contain" />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold tabular-nums">{o.orderNumber}</span>
                      <OrderStatusBadge status={o.status} />
                    </p>
                    <p className="mt-1 truncate text-sm text-muted">
                      {o.firstItemName}
                      {o.itemCount > 1 && ` ба бусад ${o.itemCount - 1}`}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <p className="hidden font-semibold tabular-nums sm:block">{formatMNT(o.total)}</p>
                  <ChevronRight className="size-5 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
