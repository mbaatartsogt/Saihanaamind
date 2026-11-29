import { ORDER_STATUS_LABELS, type OrderStatus } from "@volt/shared";
import { cn } from "@/lib/utils";

const STYLES: Record<OrderStatus, string> = {
  PENDING: "bg-warning/12 text-warning",
  PAID: "bg-volt-soft text-volt",
  PROCESSING: "bg-volt-soft text-volt",
  SHIPPED: "bg-volt-soft text-volt",
  DELIVERED: "bg-success/12 text-success",
  CANCELLED: "bg-surface-2 text-muted",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", STYLES[status], className)}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
