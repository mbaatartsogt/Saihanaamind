import {
  formatDateTime,
  formatMNT,
  formatPhone,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_INFO,
  PAYMENT_STATUS_LABELS,
  type AdminOrderDetail,
  type OrderStatus,
} from "@volt/shared";
import { AlertTriangle, ArrowLeft, Landmark, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog, Panel, table } from "@/components/admin/ui";
import { OrderStatusBadge } from "@/components/checkout/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrder, useChangeOrderStatus, useCheckOrderPayment, useConfirmPayment, useMarkRefunded } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";

/** Төлөв шилжүүлэх товчны нэр — үйлдлээр нь */
const ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  PROCESSING: "Бэлтгэж эхлэх",
  SHIPPED: "Хүргэлтэд гаргах",
  DELIVERED: "Хүргэгдсэн гэж тэмдэглэх",
};

const EVENT_LABELS: Record<string, string> = {
  INVOICE_CREATED: "Нэхэмжлэх үүссэн",
  INVOICE_CREATE_FAILED: "Нэхэмжлэх үүсгэж чадсангүй",
  CALLBACK_RECEIVED: "QPay callback ирсэн",
  CHECK_REQUESTED: "Төлбөр шалгасан",
  CHECK_PAID: "Төлбөр баталгаажсан",
  CHECK_NOT_PAID: "Төлөгдөөгүй",
  AMOUNT_MISMATCH: "Дүн зөрсөн",
  DUPLICATE_IGNORED: "Давхар мэдэгдэл алгассан",
  INVOICE_CANCELLED: "Нэхэмжлэх цуцлагдсан",
  INVOICE_EXPIRED: "Нэхэмжлэхийн хугацаа дууссан",
  MANUAL_CONFIRMED: "Дансны шилжүүлэг баталгаажсан",
  METHOD_CHANGED: "Төлбөрийн хэрэгсэл солисон",
  ERROR: "Алдаа",
  ORDER_STATUS_CHANGED: "Төлөв өөрчлөгдсөн",
  REFUNDED: "Буцаан олгосон",
};

function eventSummary(e: AdminOrderDetail["events"][number]): string | null {
  const p = (e.payload ?? {}) as Record<string, unknown>;
  if (e.type === "ORDER_STATUS_CHANGED" && typeof p.from === "string" && typeof p.to === "string") {
    const from = ORDER_STATUS_LABELS[p.from as OrderStatus] ?? p.from;
    const to = ORDER_STATUS_LABELS[p.to as OrderStatus] ?? p.to;
    return `${from} → ${to}${p.reason ? ` · ${String(p.reason)}` : ""}`;
  }
  if (e.type === "REFUNDED" && typeof p.amount === "number") return formatMNT(p.amount);
  if (e.type === "MANUAL_CONFIRMED" && typeof p.paidAmount === "number") return `${formatMNT(p.paidAmount)}${p.note ? ` · ${String(p.note)}` : ""}`;
  if (e.type === "METHOD_CHANGED" && typeof p.from === "string" && typeof p.to === "string") {
    const label = (m: string) => PAYMENT_METHOD_INFO[m as keyof typeof PAYMENT_METHOD_INFO]?.label ?? m;
    return `${label(p.from)} → ${label(p.to)}`;
  }
  if (typeof p.provider === "string" && PAYMENT_METHOD_INFO[p.provider as keyof typeof PAYMENT_METHOD_INFO]) {
    return PAYMENT_METHOD_INFO[p.provider as keyof typeof PAYMENT_METHOD_INFO].label;
  }
  if (e.type === "ERROR" && p.reason) return String(p.reason);
  return null;
}

function Timeline({ o }: { o: AdminOrderDetail }) {
  const steps = [
    { label: "Захиалсан", at: o.createdAt },
    { label: "Төлөгдсөн", at: o.paidAt },
    { label: "Хүргэлтэд гарсан", at: o.shippedAt },
    { label: "Хүргэгдсэн", at: o.deliveredAt },
    ...(o.cancelledAt ? [{ label: "Цуцлагдсан", at: o.cancelledAt }] : []),
  ];
  return (
    <ol className="space-y-3">
      {steps.map((s) => (
        <li key={s.label} className="flex items-start gap-3">
          <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", s.at ? (s.label === "Цуцлагдсан" ? "bg-sale" : "bg-volt") : "bg-line")} aria-hidden />
          <div className="text-sm">
            <p className={cn(!s.at && "text-muted")}>{s.label}</p>
            {s.at && <p className="text-xs tabular-nums text-muted">{formatDateTime(s.at)}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function CancelDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (v: boolean) => void; order: AdminOrderDetail }) {
  const [reason, setReason] = useState("");
  const change = useChangeOrderStatus(order.orderNumber);
  const paid = order.status !== "PENDING";
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Захиалга цуцлах уу?"
      description={
        paid
          ? "Нөөц, купоныг буцаана. Төлбөр төлөгдсөн тул цуцалсны дараа хэрэглэгчид мөнгийг нь буцаан олгож, энд тэмдэглэнэ."
          : "Нөөц, купоныг буцааж, QPay нэхэмжлэхийг цуцална. Цуцлахын өмнө төлбөр орсон эсэхийг дахин шалгана."
      }
      confirmText="Цуцлах"
      loading={change.isPending}
      onConfirm={() => {
        if (!reason.trim()) {
          toast.error("Цуцлах шалтгаанаа бичнэ үү");
          return;
        }
        change.mutate(
          { status: "CANCELLED", reason: reason.trim() },
          {
            onSuccess: () => {
              toast.success("Захиалга цуцлагдлаа");
              onOpenChange(false);
              setReason("");
            },
            onError: (err) => toast.error(getErrorMessage(err)),
          },
        );
      }}
    >
      <Field label="Шалтгаан" hint="Хэрэглэгч захиалгынхаа хуудсанд харна" className="mb-4">
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} autoFocus />
      </Field>
    </ConfirmDialog>
  );
}

/** Дансаар шилжүүлсэн төлбөрийг банкны хуулгаас шалгаад баталгаажуулах */
function ConfirmPaymentDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (v: boolean) => void; order: AdminOrderDetail }) {
  const [amount, setAmount] = useState(String(order.total));
  const [note, setNote] = useState("");
  const confirm = useConfirmPayment(order.orderNumber);
  const n = Number(amount);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Төлбөр орсныг баталгаажуулах уу?"
      description={`Банкны хуулгаас гүйлгээний утга "${order.orderNumber}", дүн ${formatMNT(order.total)}-тэй шилжүүлэг орсныг шалгасны дараа баталгаажуулна. Буцаах боломжгүй.`}
      confirmText="Баталгаажуулах"
      danger={false}
      loading={confirm.isPending}
      onConfirm={() => {
        if (!Number.isInteger(n) || n < order.total) {
          toast.error(`Орсон дүн ${formatMNT(order.total)}-с багагүй байна`);
          return;
        }
        confirm.mutate(
          { amount: n, note: note.trim() || undefined },
          {
            onSuccess: () => {
              toast.success("Төлбөр баталгаажлаа — захиалга идэвхжлээ");
              onOpenChange(false);
            },
            onError: (err) => toast.error(getErrorMessage(err)),
          },
        );
      }}
    >
      <div className="mb-4 space-y-3">
        <Field label="Орсон дүн (₮)">
          <Input type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Тэмдэглэл" optional hint="Жишээ: Хаан банк, 14:32 гүйлгээ">
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        </Field>
      </div>
    </ConfirmDialog>
  );
}

export default function OrderDetailPage() {
  const { orderNumber = "" } = useParams();
  usePageTitle(`Захиалга ${orderNumber}`);
  const { data: o, isPending, error } = useAdminOrder(orderNumber);
  const change = useChangeOrderStatus(orderNumber);
  const check = useCheckOrderPayment(orderNumber);
  const refund = useMarkRefunded(orderNumber);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="font-medium">Захиалга олдсонгүй</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/admin/orders">Захиалга руу буцах</Link>
        </Button>
      </div>
    );
  }
  if (isPending || !o) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  const forward = o.allowedTransitions.filter((s) => s !== "CANCELLED");
  const paidPayment = o.payments.find((p) => p.status === "PAID");

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Захиалга руу буцах">
          <Link to="/admin/orders">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] tabular-nums">{o.orderNumber}</h1>
            <OrderStatusBadge status={o.status} />
          </div>
          <p className="text-sm text-muted">
            {formatDateTime(o.createdAt)} · {PAYMENT_METHOD_INFO[o.paymentMethod].label}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {o.canConfirmPayment && (
            <Button variant="ink" size="sm" onClick={() => setConfirmOpen(true)}>
              <Landmark /> Төлбөр орсныг баталгаажуулах
            </Button>
          )}
          {o.status === "PENDING" && o.paymentMethod !== "BANK_TRANSFER" && (
            <Button
              variant="outline"
              size="sm"
              loading={check.isPending}
              onClick={() =>
                check.mutate(undefined, {
                  onSuccess: (r) => toast[r.status === "PENDING" ? "info" : "success"](r.status === "PENDING" ? "Төлбөр хараахан ороогүй байна" : "Төлбөр орсон байна"),
                  onError: (err) => toast.error(getErrorMessage(err)),
                })
              }
            >
              <RefreshCw /> Төлбөр шалгах
            </Button>
          )}
          {o.allowedTransitions.includes("CANCELLED") && (
            <Button variant="outline" size="sm" className="text-sale" onClick={() => setCancelOpen(true)}>
              Цуцлах
            </Button>
          )}
          {forward.map((s, i) => (
            <Button
              key={s}
              variant={i === 0 ? "ink" : "outline"}
              size="sm"
              loading={change.isPending && change.variables?.status === s}
              disabled={change.isPending}
              onClick={() =>
                change.mutate(
                  { status: s },
                  {
                    onSuccess: () => toast.success(`Төлөв: ${ORDER_STATUS_LABELS[s]}`),
                    onError: (err) => toast.error(getErrorMessage(err)),
                  },
                )
              }
            >
              {ACTION_LABELS[s] ?? ORDER_STATUS_LABELS[s]}
            </Button>
          ))}
        </div>
      </div>

      {o.needsAttention && paidPayment && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-sale/30 bg-sale/8 px-5 py-4">
          <AlertTriangle className="size-5 shrink-0 text-sale" aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-sale">Төлбөрийг буцаан олгох шаардлагатай</p>
            <p className="text-muted">
              Захиалга цуцлагдсан боловч {formatMNT(paidPayment.paidAmount ?? paidPayment.amount)} төлөгдсөн байна. Банкаар/QPay-ээр буцаан шилжүүлсний дараа тэмдэглэнэ үү.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setRefundOpen(true)}>
            Буцаан олгосон
          </Button>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <Panel title={`Бараа (${o.items.length})`} bodyClassName="p-0">
            <ul>
              {o.items.map((i) => (
                <li key={i.sku} className="flex items-center gap-3 border-b border-line/70 px-5 py-3 last:border-0">
                  <div className="size-12 shrink-0 overflow-hidden rounded-md bg-surface">
                    {i.imageUrl && <img src={assetUrl(i.imageUrl)} alt="" className="size-full object-contain p-1" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link to={`/admin/products/${i.productId}`} className="line-clamp-1 text-sm font-medium hover:underline">
                        {i.name}
                      </Link>
                    ) : (
                      <span className="line-clamp-1 text-sm font-medium">{i.name}</span>
                    )}
                    <span className="text-xs text-muted">
                      {i.variantName} · {i.sku}
                    </span>
                  </div>
                  <span className="text-sm tabular-nums text-muted">
                    {formatMNT(i.unitPrice)} × {i.quantity}
                  </span>
                  <span className="w-28 text-right text-sm font-medium tabular-nums">{formatMNT(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Барааны дүн</dt>
                <dd className="tabular-nums">{formatMNT(o.subtotal)}</dd>
              </div>
              {o.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Хөнгөлөлт {o.couponCode && <span className="font-medium text-ink">({o.couponCode})</span>}</dt>
                  <dd className="tabular-nums text-sale">−{formatMNT(o.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Хүргэлт</dt>
                <dd className="tabular-nums">{o.shippingFee ? formatMNT(o.shippingFee) : "Үнэгүй"}</dd>
              </div>
              <div className="flex justify-between pt-1.5 text-base font-semibold">
                <dt>Нийт</dt>
                <dd className="tabular-nums">{formatMNT(o.total)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Төлбөр" bodyClassName="p-0">
            {o.payments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">Нэхэмжлэх үүсээгүй</p>
            ) : (
              <div className={table.wrap}>
                <table className={cn(table.table, "min-w-[640px]")}>
                  <thead>
                    <tr>
                      <th className={table.th}>Хэрэгсэл</th>
                      <th className={table.th}>Нэхэмжлэх</th>
                      <th className={table.th}>Төлөв</th>
                      <th className={table.th}>Үүссэн</th>
                      <th className={table.th}>Төлсөн</th>
                      <th className={cn(table.th, "text-right")}>Дүн</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.payments.map((p) => (
                      <tr key={p.id}>
                        <td className={cn(table.td, "whitespace-nowrap")}>{PAYMENT_METHOD_INFO[p.provider].label}</td>
                        <td className={cn(table.td, "max-w-[140px] truncate font-mono text-xs")} title={p.invoiceId}>
                          {p.invoiceId}
                        </td>
                        <td className={table.td}>{PAYMENT_STATUS_LABELS[p.status]}</td>
                        <td className={cn(table.td, "whitespace-nowrap text-muted tabular-nums")}>{formatDateTime(p.createdAt)}</td>
                        <td className={cn(table.td, "whitespace-nowrap text-muted tabular-nums")}>{p.paidAt ? formatDateTime(p.paidAt) : "—"}</td>
                        <td className={cn(table.td, table.num)}>{formatMNT(p.paidAmount ?? p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Үйл явдлын бүртгэл" bodyClassName="p-0">
            {o.events.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">Бүртгэл алга</p>
            ) : (
              <ul>
                {o.events.map((e) => {
                  const summary = eventSummary(e);
                  return (
                    <li key={e.id} className="border-b border-line/70 px-5 py-2.5 text-sm last:border-0">
                      <details>
                        <summary className="flex cursor-pointer list-none items-center gap-3">
                          <span className="w-32 shrink-0 text-xs tabular-nums text-muted">{formatDateTime(e.createdAt)}</span>
                          <span className={cn("font-medium", (e.type === "ERROR" || e.type === "AMOUNT_MISMATCH") && "text-sale")}>
                            {EVENT_LABELS[e.type] ?? e.type}
                          </span>
                          {summary && <span className="truncate text-muted">{summary}</span>}
                        </summary>
                        {e.payload != null && (
                          <pre className="mt-2 max-h-60 overflow-auto rounded-md bg-surface p-3 text-xs leading-relaxed">{JSON.stringify(e.payload, null, 2)}</pre>
                        )}
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Хэрэглэгч">
            <p className="font-medium">{o.customer.name}</p>
            {o.customer.email && <p className="text-sm text-muted">{o.customer.email}</p>}
            {o.customer.phone && <p className="text-sm tabular-nums text-muted">{formatPhone(o.customer.phone)}</p>}
          </Panel>
          <Panel title="Хүргэлтийн хаяг">
            <address className="space-y-0.5 text-sm not-italic">
              <p className="font-medium">{o.shipping.name}</p>
              <p className="tabular-nums">
                <a href={`tel:${o.shipping.phone}`} className="hover:underline">
                  {formatPhone(o.shipping.phone)}
                </a>
              </p>
              <p className="text-muted">
                {o.shipping.city}, {o.shipping.district}
                {o.shipping.khoroo ? `, ${o.shipping.khoroo}` : ""}
              </p>
              <p className="text-muted">{o.shipping.detail}</p>
            </address>
            {o.note && (
              <div className="mt-3 rounded-md bg-surface px-3 py-2 text-sm">
                <p className="text-xs text-muted">Тэмдэглэл</p>
                {o.note}
              </div>
            )}
          </Panel>
          <Panel title="Явц">
            <Timeline o={o} />
            {o.cancelReason && <p className="mt-3 rounded-md bg-surface px-3 py-2 text-sm">Шалтгаан: {o.cancelReason}</p>}
          </Panel>
        </div>
      </div>

      <CancelDialog open={cancelOpen} onOpenChange={setCancelOpen} order={o} />
      {o.canConfirmPayment && <ConfirmPaymentDialog open={confirmOpen} onOpenChange={setConfirmOpen} order={o} />}
      <ConfirmDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        title="Буцаан олголтыг тэмдэглэх үү?"
        description="Энэ үйлдэл мөнгө шилжүүлэхгүй — зөвхөн та буцаан олгосныг бүртгэнэ. Буцаах боломжгүй."
        confirmText="Тэмдэглэх"
        loading={refund.isPending}
        onConfirm={() =>
          refund.mutate(undefined, {
            onSuccess: () => {
              toast.success("Буцаан олголт бүртгэгдлээ");
              setRefundOpen(false);
            },
            onError: (err) => toast.error(getErrorMessage(err)),
          })
        }
      />
    </>
  );
}
