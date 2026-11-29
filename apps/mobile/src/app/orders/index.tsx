import { formatDateTime, formatMNT } from "@volt/shared";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { ChevronRight, Package } from "lucide-react-native";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { Card, EmptyState, ErrorState, Loading, Txt } from "@/components/ui";
import { useMe } from "@/features/auth";
import { useOrders } from "@/features/orders";
import { getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";

export default function OrdersScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: user, isPending: userPending } = useMe();
  const { data, isPending, isError, error, refetch, isFetching } = useOrders();

  if (userPending) return <Loading />;
  if (!user) return <Redirect href={{ pathname: "/login", params: { next: "/orders" } }} />;
  if (isPending) return <Loading />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <FlatList
      data={data}
      keyExtractor={(o) => o.orderNumber}
      contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: insets.bottom + 32 }}
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} tintColor={c.volt} />}
      ListEmptyComponent={<EmptyState icon={Package} title="Захиалга алга" text="Анхны захиалгаа хийгээрэй." action="Дэлгүүр хэсэх" onAction={() => router.navigate("/")} />}
      renderItem={({ item: o }) => (
        <Pressable
          onPress={() => router.push({ pathname: "/orders/[orderNumber]", params: { orderNumber: o.orderNumber } })}
          accessibilityRole="button"
          accessibilityLabel={`Захиалга ${o.orderNumber}, ${formatMNT(o.total)}`}
        >
          {({ pressed }) => (
            <Card style={{ opacity: pressed ? 0.8 : 1, gap: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}>{o.orderNumber}</Txt>
                  <Txt variant="caption" tone="muted">
                    {formatDateTime(o.createdAt)}
                  </Txt>
                </View>
                <OrderStatusBadge status={o.status} />
                <ChevronRight size={18} color={c.muted} />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {o.images.slice(0, 3).map((src, i) => (
                    <View key={i} style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: c.canvas, alignItems: "center", justifyContent: "center" }}>
                      <Image source={assetUrl(src)} contentFit="contain" style={{ width: 38, height: 38 }} />
                    </View>
                  ))}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="small" numberOfLines={1}>
                    {o.firstItemName}
                    {o.itemCount > 1 ? ` + ${o.itemCount - 1}` : ""}
                  </Txt>
                  <Txt style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatMNT(o.total)}</Txt>
                </View>
              </View>
            </Card>
          )}
        </Pressable>
      )}
    />
  );
}
