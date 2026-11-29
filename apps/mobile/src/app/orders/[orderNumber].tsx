import { formatDateTime, formatMNT, formatPhone, ORDER_STATUS_LABELS, PAYMENT_METHOD_INFO, type OrderDto, type OrderStatus } from "@volt/shared";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Check, Clock, PackageX } from "lucide-react-native";
import { useState } from "react";
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaymentSheet } from "@/components/PaymentSheet";
import { toast } from "@/components/Toast";
import { Button, Card, Divider, EmptyState, ErrorState, Loading, Row, Txt } from "@/components/ui";
import { useCancelOrder, useOrder } from "@/features/orders";
import { ApiError, getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";

const STEPS: OrderStatus[] = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

function Timeline({ order }: { order: OrderDto }) {
  const { c } = useTheme();
  if (order.status === "CANCELLED") {
    return (
      <Card>
        <Txt style={{ fontWeight: "600" }}>Захиалга цуцлагдсан</Txt>
        <Txt variant="small" tone="muted" style={{ marginTop: 2 }}>
          {order.cancelReason}
          {order.cancelledAt ? ` · ${formatDateTime(order.cancelledAt)}` : ""}
        </Txt>
      </Card>
    );
  }
  const current = STEPS.indexOf(order.status);
  const dates: Partial<Record<OrderStatus, string | null>> = { PENDING: order.createdAt, PAID: order.paidAt, SHIPPED: order.shippedAt, DELIVERED: order.deliveredAt };
  return (
    <View accessibilityLabel={`Явц: ${ORDER_STATUS_LABELS[order.status]}`}>
      {STEPS.map((s, i) => {
        const done = i <= current;
        const last = i === STEPS.length - 1;
        return (
          <View key={s} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ alignItems: "center", width: 22 }}>
              <View style={[styles.node, { backgroundColor: done ? c.volt : c.canvas, borderColor: done ? c.volt : c.line }]}>
                {done ? <Check size={12} color={c.voltInk} strokeWidth={3} /> : null}
              </View>
              {!last ? <View style={{ width: 2, flex: 1, minHeight: 22, backgroundColor: i < current ? c.volt : c.line }} /> : null}
            </View>
            <View style={{ paddingBottom: last ? 0 : 14, flex: 1 }}>
              <Txt style={{ fontWeight: done ? "600" : "400" }} tone={done ? "ink" : "muted"}>
                {ORDER_STATUS_LABELS[s]}
              </Txt>
              {dates[s] && done ? (
                <Txt variant="caption" tone="muted">
                  {formatDateTime(dates[s]!)}
                </Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function OrderDetailScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ orderNumber: string; pay?: string; payment?: string }>();
  const orderNumber = (params.orderNumber ?? "").toUpperCase();
  const { data: order, isPending, isError, error, refetch, isFetching } = useOrder(orderNumber);
  const cancel = useCancelOrder(orderNumber);
  const [payOpen, setPayOpen] = useState(false);
  const [autoDismissed, setAutoDismissed] = useState(false);
  // Checkout-оос (pay=1) эсвэл карт/SocialPay-ээс буцаж ирэхэд (payment=return) төлбөрийн цонхыг нээнэ
  const autoOpen = !!order && !autoDismissed && ((params.pay === "1" && order.status === "PENDING") || params.payment === "return");

  if (isError) {
    if (error instanceof ApiError && error.status === 404)
      return <EmptyState icon={PackageX} title="Захиалга олдсонгүй" action="Миний захиалга" onAction={() => router.replace("/orders")} />;
    return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />;
  }
  if (isPending || !order) return <Loading />;

  const pending = order.status === "PENDING";

  const confirmCancel = () => {
    const run = () =>
      cancel.mutate(undefined, {
        onSuccess: () => toast.success("Захиалга цуцлагдлаа"),
        onError: (e) => toast.error(getErrorMessage(e)),
      });
    if (Platform.OS === "web") run();
    else
      Alert.alert("Захиалга цуцлах уу?", "Бараа нөөцөд буцаагдана.", [
        { text: "Үгүй", style: "cancel" },
        { text: "Цуцлах", style: "destructive", onPress: run },
      ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: order.orderNumber }} />
      <ScrollView
        style={{ backgroundColor: c.canvas }}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 18 }}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} tintColor={c.volt} />}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View>
            <Txt variant="heading" style={{ fontVariant: ["tabular-nums"] }}>
              {order.orderNumber}
            </Txt>
            <Txt variant="small" tone="muted">
              {formatDateTime(order.createdAt)}
            </Txt>
          </View>
          <OrderStatusBadge status={order.status} />
        </View>

        {pending ? (
          <View style={[styles.alert, { backgroundColor: c.warningSoft }]}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Clock size={22} color={c.warning} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: "600" }}>Төлбөр хүлээгдэж байна</Txt>
                <Txt variant="small" tone="muted" style={{ marginTop: 2 }}>
                  {order.expiresAt ? `${formatDateTime(order.expiresAt)}-аас өмнө төлөхгүй бол захиалга автоматаар цуцлагдана.` : "Төлбөрөө төлнө үү."}
                </Txt>
              </View>
            </View>
            <Button title={PAYMENT_METHOD_INFO[order.paymentMethod].action} onPress={() => setPayOpen(true)} style={{ marginTop: 14 }} />
          </View>
        ) : null}

        {order.status === "PAID" ? (
          <View style={[styles.alert, { backgroundColor: c.successSoft, flexDirection: "row", gap: 10, alignItems: "center" }]}>
            <Check size={20} color={c.success} />
            <Txt tone="success" style={{ fontWeight: "600", flex: 1 }}>
              Төлбөр төлөгдсөн. Захиалгыг тань бэлтгэж байна.
            </Txt>
          </View>
        ) : null}

        <Timeline order={order} />

        <View>
          <Txt variant="title" style={{ marginBottom: 6 }}>
            Бараа ({order.items.length})
          </Txt>
          {order.items.map((i, idx) => (
            <View key={i.sku + idx}>
              {idx > 0 ? <Divider /> : null}
              <Pressable
                disabled={!i.productSlug}
                onPress={() => i.productSlug && router.push({ pathname: "/product/[slug]", params: { slug: i.productSlug } })}
                style={{ flexDirection: "row", gap: 12, paddingVertical: 12, alignItems: "center" }}
              >
                <View style={[styles.thumb, { backgroundColor: c.surface }]}>
                  {i.imageUrl ? <Image source={assetUrl(i.imageUrl)} contentFit="contain" style={{ width: 50, height: 50 }} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={2} style={{ fontWeight: "500" }}>
                    {i.name}
                  </Txt>
                  <Txt variant="small" tone="muted">
                    {i.variantName} · {i.quantity} ш
                  </Txt>
                </View>
                <Txt style={{ fontWeight: "600", fontVariant: ["tabular-nums"] }}>{formatMNT(i.lineTotal)}</Txt>
              </Pressable>
            </View>
          ))}
        </View>

        <Card>
          <Row label="Барааны үнэ" value={formatMNT(order.subtotal)} />
          {order.discount > 0 ? <Row label={`Хөнгөлөлт${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`−${formatMNT(order.discount)}`} tone="success" /> : null}
          <Row label="Хүргэлт" value={order.shippingFee === 0 ? "Үнэгүй" : formatMNT(order.shippingFee)} />
          <Divider style={{ marginVertical: 8 }} />
          <Row label="Нийт" value={formatMNT(order.total)} strong />
          <Row label="Төлбөр" value={PAYMENT_METHOD_INFO[order.paymentMethod].label} />
        </Card>

        <Card style={{ gap: 4 }}>
          <Txt variant="title" style={{ marginBottom: 4 }}>
            Хүргэлт
          </Txt>
          <Txt>
            {order.shipping.name}, {formatPhone(order.shipping.phone)}
          </Txt>
          <Txt tone="muted">
            {order.shipping.city}, {order.shipping.district}
            {order.shipping.khoroo ? `, ${order.shipping.khoroo}` : ""}, {order.shipping.detail}
          </Txt>
          {order.note ? (
            <Txt variant="small" tone="muted" style={{ marginTop: 6 }}>
              Тэмдэглэл: {order.note}
            </Txt>
          ) : null}
        </Card>

        {pending ? <Button title="Захиалга цуцлах" variant="danger" loading={cancel.isPending} onPress={confirmCancel} /> : null}
      </ScrollView>

      <PaymentSheet
        order={order}
        open={payOpen || autoOpen}
        onClose={() => {
          setPayOpen(false);
          setAutoDismissed(true);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  alert: { borderRadius: radius.lg, padding: 16 },
  node: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  thumb: { width: 62, height: 62, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
