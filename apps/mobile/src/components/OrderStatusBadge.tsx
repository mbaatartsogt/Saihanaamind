import { ORDER_STATUS_LABELS, type OrderStatus } from "@volt/shared";
import { Text, View } from "react-native";
import { radius, useTheme } from "@/lib/theme";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { c } = useTheme();
  const tone: Record<OrderStatus, [string, string]> = {
    PENDING: [c.warningSoft, c.warning],
    PAID: [c.voltSoft, c.volt],
    PROCESSING: [c.voltSoft, c.volt],
    SHIPPED: [c.voltSoft, c.volt],
    DELIVERED: [c.successSoft, c.success],
    CANCELLED: [c.surface2, c.muted],
  };
  const [bg, fg] = tone[status];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: "700" }}>{ORDER_STATUS_LABELS[status]}</Text>
    </View>
  );
}
