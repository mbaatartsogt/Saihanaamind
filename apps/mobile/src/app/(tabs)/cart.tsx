import { formatMNT, type CartLine } from "@volt/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Lock, ShoppingBag, Tag, Trash2, Truck } from "lucide-react-native";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { toast } from "@/components/Toast";
import { Button, Card, Divider, EmptyState, ErrorState, Input, Loading, QuantityStepper, Row, Txt } from "@/components/ui";
import { useMe } from "@/features/auth";
import { useCart, useCartActions } from "@/features/cart";
import { getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";
import { useGuestCart } from "@/stores/cart";

const ISSUE_TEXT = {
  UNAVAILABLE: "Худалдаанаас хасагдсан",
  OUT_OF_STOCK: "Нөөц дууссан",
  QTY_REDUCED: "Нөөц хүрэлцэхгүй — тоог багасгасан",
} as const;

function Line({ line }: { line: CartLine }) {
  const { c } = useTheme();
  const { setQuantity, remove } = useCartActions();
  return (
    <View style={{ flexDirection: "row", gap: 14, paddingVertical: 16 }}>
      <Pressable
        onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: line.slug } })}
        style={[styles.thumb, { backgroundColor: c.surface }]}
        accessibilityRole="link"
        accessibilityLabel={line.name}
      >
        {line.image ? <Image source={assetUrl(line.image.url)} contentFit="contain" style={{ width: 70, height: 70 }} /> : null}
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt numberOfLines={2} style={{ fontWeight: "500" }}>
          {line.name}
        </Txt>
        <Txt variant="small" tone="muted">
          {line.variantName}
        </Txt>
        {line.issue ? (
          <Txt variant="small" tone="sale">
            {ISSUE_TEXT[line.issue]}
          </Txt>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
          <QuantityStepper
            value={line.quantity}
            max={Math.max(1, line.maxQuantity)}
            onChange={(q) => setQuantity.mutate({ variantId: line.variantId, quantity: q })}
            disabled={line.issue === "UNAVAILABLE" || line.issue === "OUT_OF_STOCK"}
          />
          <View style={{ alignItems: "flex-end" }}>
            <Txt style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatMNT(line.lineTotal)}</Txt>
            {line.compareAtPrice ? (
              <Txt variant="caption" tone="muted" style={{ textDecorationLine: "line-through" }}>
                {formatMNT(line.compareAtPrice * line.billableQuantity)}
              </Txt>
            ) : null}
          </View>
        </View>
      </View>
      <Pressable
        onPress={() => remove.mutate(line.variantId)}
        accessibilityRole="button"
        accessibilityLabel={`${line.name} хасах`}
        hitSlop={10}
        style={{ paddingTop: 2 }}
      >
        <Trash2 size={18} color={c.muted} />
      </Pressable>
    </View>
  );
}

export default function CartScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: user } = useMe();
  const { cart, isLoading, isError, error, refetch, isFetching } = useCart();
  const couponCode = useGuestCart((s) => s.couponCode);
  const { setCoupon } = useCartActions();
  const [code, setCode] = useState("");

  const header = (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 6 }}>
      <Txt variant="display" accessibilityRole="header">
        Сагс
      </Txt>
    </View>
  );

  if (isLoading)
    return (
      <View style={{ flex: 1, backgroundColor: c.canvas }}>
        {header}
        <Loading />
      </View>
    );

  if (isError || !cart)
    return (
      <View style={{ flex: 1, backgroundColor: c.canvas }}>
        {header}
        <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
      </View>
    );

  if (cart.items.length === 0)
    return (
      <View style={{ flex: 1, backgroundColor: c.canvas }}>
        {header}
        <EmptyState icon={ShoppingBag} title="Сагс хоосон байна" text="Таалагдсан бараагаа сагсанд нэмээрэй." action="Дэлгүүр хэсэх" onAction={() => router.navigate("/")} />
      </View>
    );

  const applyCoupon = () => {
    const v = code.trim().toUpperCase();
    if (!v) return;
    setCoupon(v);
    setCode("");
  };
  const freePct = cart.freeShippingThreshold > 0 ? Math.min(100, (cart.subtotal / cart.freeShippingThreshold) * 100) : 100;

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      {header}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} tintColor={c.volt} />}
        keyboardShouldPersistTaps="handled"
      >
        <Txt tone="muted">{cart.itemCount} бараа</Txt>

        {/* Үнэгүй хүргэлт хүртэл */}
        <Card style={{ marginTop: 14, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Truck size={18} color={c.ink} />
            <Txt variant="small" style={{ flex: 1 }}>
              {cart.remainingForFreeShipping > 0 ? (
                <>
                  Үнэгүй хүргэлт хүртэл <Txt variant="small" style={{ fontWeight: "700" }}>{formatMNT(cart.remainingForFreeShipping)}</Txt> дутуу
                </>
              ) : (
                "Танд хүргэлт үнэгүй"
              )}
            </Txt>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface2, overflow: "hidden" }}>
            <View style={{ width: `${freePct}%`, height: "100%", backgroundColor: cart.remainingForFreeShipping > 0 ? c.volt : c.success }} />
          </View>
        </Card>

        <View style={{ marginTop: 6 }}>
          {cart.items.map((line, i) => (
            <View key={line.variantId}>
              {i > 0 ? <Divider /> : null}
              <Line line={line} />
            </View>
          ))}
        </View>

        {/* Купон */}
        <Card style={{ marginTop: 8 }}>
          <Txt variant="label" style={{ marginBottom: 10 }}>
            Купон код
          </Txt>
          {cart.coupon ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Tag size={18} color={c.success} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: "600" }}>{cart.coupon.code}</Txt>
                {cart.coupon.description ? (
                  <Txt variant="small" tone="muted">
                    {cart.coupon.description}
                  </Txt>
                ) : null}
              </View>
              <Button title="Хасах" size="sm" variant="ghost" onPress={() => setCoupon(null)} />
            </View>
          ) : (
            <>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Input
                  value={code}
                  onChangeText={setCode}
                  placeholder="Жишээ: WELCOME10"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  onSubmitEditing={applyCoupon}
                  returnKeyType="done"
                  style={{ flex: 1, minWidth: 0 }}
                  accessibilityLabel="Купон код"
                />
                <Button title="Ашиглах" variant="ink" onPress={applyCoupon} disabled={!code.trim()} />
              </View>
              {couponCode && cart.couponError ? (
                <Txt variant="small" tone="sale" style={{ marginTop: 8 }}>
                  {couponCode}: {cart.couponError}
                </Txt>
              ) : null}
            </>
          )}
        </Card>

        {/* Дүн */}
        <View style={{ marginTop: 18 }}>
          <Row label="Барааны үнэ" value={formatMNT(cart.subtotal)} />
          {cart.discount > 0 ? <Row label={`Хөнгөлөлт (${cart.coupon?.code})`} value={`−${formatMNT(cart.discount)}`} tone="success" /> : null}
          <Row label={cart.shippingEstimated ? "Хүргэлт (УБ, тооцоолсон)" : "Хүргэлт"} value={cart.shippingFee === 0 ? "Үнэгүй" : formatMNT(cart.shippingFee)} />
          <Divider style={{ marginVertical: 8 }} />
          <Row label="Нийт" value={formatMNT(cart.total)} strong />
        </View>
      </ScrollView>

      <View style={[styles.bar, { backgroundColor: c.canvas, borderColor: c.line }]}>
        {!cart.canCheckout ? (
          <Txt variant="small" tone="sale" style={{ textAlign: "center", marginBottom: 8 }}>
            Асуудалтай барааг хасаж, дахин оролдоно уу
          </Txt>
        ) : null}
        <Button
          title={`Захиалах · ${formatMNT(cart.total)}`}
          size="lg"
          icon={Lock}
          disabled={!cart.canCheckout}
          onPress={() => {
            if (!user) {
              toast.info("Захиалга хийхийн тулд нэвтэрнэ үү", { description: "Сагс тань хадгалагдана" });
              router.push({ pathname: "/login", params: { next: "/checkout" } });
              return;
            }
            router.push("/checkout");
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 84, height: 84, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
