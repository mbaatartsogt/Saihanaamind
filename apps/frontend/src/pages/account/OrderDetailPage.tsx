import { formatDateTime, formatMNT, formatPhone, ORDER_STATUS_LABELS, PAYMENT_METHOD_INFO, type OrderDto, type OrderStatus } from "@volt/shared";
import { ArrowLeft, Check, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { OrderStatusBadge } from "@/components/checkout/OrderStatusBadge";
import { PaymentModal } from "@/components/checkout/PaymentModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCancelOrder, useOrder } from "@/features/orders/hooks";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";
import NotFoundPage from "../NotFoundPage";

const STEPS: OrderStatus[] = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

function Timeline({ order }: { order: OrderDto }) {
  if (order.status === "CANCELLED") {
    return (
      <div className="rounded-lg bg-surface p-4 text-sm">
        <p className="font-medium">Захиалга цуцлагдсан</p>
        <p className="mt-0.5 text-muted">
          {order.cancelReason}
          {order.cancelledAt && ` · ${formatDateTime(order.cancelledAt)}`}
        </p>
      </div>
    );
  }
  const current = STEPS.indexOf(order.status);
  const dates: Partial<Record<OrderStatus, string | null>> = {
    PENDING: order.createdAt,
    PAID: order.paidAt,
    SHIPPED: order.shippedAt,
    DELIVERED: order.deliveredAt,
  };
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Захиалгын явц">
      {STEPS.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s} className="flex flex-col gap-2" aria-current={i === current ? "step" : undefined}>
            <span className={cn("h-1 rounded-full", done ? "bg-volt" : "bg-surface-2")} />
            <span className={cn("text-xs leading-tight", done ? "font-medium text-ink" : "text-muted")}>{ORDER_STATUS_LABELS[s]}</span>
            {dates[s] && done && <span className="hidden text-[11px] text-muted sm:block">{formatDateTime(dates[s]!)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export default function OrderDetailPage() {
  const { orderNumber = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: order, isPending, isError, error } = useOrder(orderNumber);
  const cancel = useCancelOrder(orderNumber);
  const [payOpen, setPayOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  usePageTitle(`Захиалга ${orderNumber}`);

  // Checkout-оос (?pay=1) эсвэл карт/SocialPay-ийн хуудаснаас (?payment=return) ирсэн бол төлбөрийн цонхыг нээнэ
  useEffect(() => {
    if (order && (params.get("pay") === "1" || params.get("payment") === "return")) {
      if (order.status === "PENDING" || params.get("payment") === "return") setPayOpen(true);
      const next = new URLSearchParams(params);
      next.delete("pay");
      next.delete("payment");
      setParams(next, { replace: true });
    }
  }, [order, params, setParams]);

  if (isError) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return <NotFoundPage />;
    return <p className="py-10 text-muted">{getErrorMessage(error)}</p>;
  }
  if (isPending || !order) return <Skeleton className="h-96 w-full rounded-lg" />;

  const pending = order.status === "PENDING";

  return (
    <div>
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Бүх захиалга
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex flex-wrap items-center gap-2.5 text-xl font-semibold tabular-nums">
            {order.orderNumber} <OrderStatusBadge status={order.status} />
          </h2>
          <p className="mt-1 text-sm text-muted">{formatDateTime(order.createdAt)}</p>
        </div>
      </div>

      {pending && (
        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-warning/40 bg-warning/8 p-5 sm:flex-row sm:items-center">
          <Clock className="size-6 shrink-0 text-warning" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">Төлбөр хүлээгдэж байна</p>
            <p className="mt-0.5 text-sm text-muted">
              {order.expiresAt ? `${formatDateTime(order.expiresAt)}-аас өмнө төлөхгүй бол захиалга автоматаар цуцлагдана.` : "Төлбөрөө төлнө үү."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setPayOpen(true)}>{PAYMENT_METHOD_INFO[order.paymentMethod].action}</Button>
          </div>
        </div>
      )}
      {order.status === "PAID" && (
        <p className="mt-6 flex items-center gap-2 rounded-xl bg-success/10 p-4 text-sm font-medium text-success">
          <Check className="size-5" /> Төлбөр төлөгдсөн. Захиалгыг тань бэлтгэж байна.
        </p>
      )}

      <div className="mt-8">
        <Timeline order={order} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_300px]">
        <section aria-labelledby="items-title">
          <h3 id="items-title" className="font-semibold">
            Бараа
          </h3>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {order.items.map((i) => (
              <li key={i.sku + i.variantName} className="flex items-center gap-4 py-4">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-md bg-surface">
                  {i.imageUrl && <img src={assetUrl(i.imageUrl)} alt="" className="size-12 object-contain" />}
                </span>
                <span className="min-w-0 flex-1">
                  {i.productSlug ? (
                    <Link to={`/products/${i.productSlug}`} className="font-medium hover:underline">
                      {i.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{i.name}</span>
                  )}
                  <span className="block text-sm text-muted">
                    {i.variantName} · {i.quantity} × {formatMNT(i.unitPrice)}
                  </span>
                </span>
                <span className="font-medium tabular-nums">{formatMNT(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-muted">Барааны үнэ</dt>
              <dd className="tabular-nums">{formatMNT(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-success">
                <dt>Хөнгөлөлт {order.couponCode && `(${order.couponCode})`}</dt>
                <dd className="tabular-nums">−{formatMNT(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Хүргэлт</dt>
              <dd className="tabular-nums">{order.shippingFee === 0 ? "Үнэгүй" : formatMNT(order.shippingFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
              <dt>Нийт</dt>
              <dd className="tabular-nums">{formatMNT(order.total)}</dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-6">
          <section className="rounded-lg bg-surface p-5 text-sm leading-relaxed">
            <h3 className="font-semibold">Хүргэлтийн хаяг</h3>
            <p className="mt-2">
              {order.shipping.name}, {formatPhone(order.shipping.phone)}
            </p>
            <p className="text-muted">
              {order.shipping.city}, {order.shipping.district}
              {order.shipping.khoroo ? `, ${order.shipping.khoroo}` : ""}
              <br />
              {order.shipping.detail}
            </p>
            <h3 className="mt-4 font-semibold">Төлбөрийн хэрэгсэл</h3>
            <p className="mt-1 text-muted">{PAYMENT_METHOD_INFO[order.paymentMethod].label}</p>
            {order.note && (
              <>
                <h3 className="mt-4 font-semibold">Тэмдэглэл</h3>
                <p className="mt-1 text-muted">{order.note}</p>
              </>
            )}
          </section>

          {pending &&
            (confirmCancel ? (
              <div className="rounded-lg border border-line p-4 text-sm">
                <p>Захиалгаа цуцлах уу? Бараа нөөцөд буцна.</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>
                    Үгүй
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={cancel.isPending}
                    onClick={() =>
                      cancel.mutate(undefined, {
                        onSuccess: () => {
                          toast.success("Захиалга цуцлагдлаа");
                          setConfirmCancel(false);
                        },
                        onError: (e) => toast.error(getErrorMessage(e)),
                      })
                    }
                  >
                    Цуцлах
                  </Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmCancel(true)} className="text-sm text-muted hover:text-sale">
                Захиалга цуцлах
              </button>
            ))}
        </aside>
      </div>

      <PaymentModal order={order} open={payOpen} onOpenChange={setPayOpen} />
    </div>
  );
}
