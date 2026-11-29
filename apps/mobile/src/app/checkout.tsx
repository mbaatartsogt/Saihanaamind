import { formatMNT, formatPhone, PAYMENT_METHOD_INFO, type PaymentMethod } from "@volt/shared";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { Lock, MapPin, Plus } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PaymentMethodPicker } from "@/components/PaymentMethodPicker";
import { toast } from "@/components/Toast";
import { Button, Card, Divider, Field, Input, Loading, Row, Skeleton, Txt } from "@/components/ui";
import { useAddresses } from "@/features/account";
import { useMe } from "@/features/auth";
import { useCart } from "@/features/cart";
import { useCreateOrder, usePaymentMethods } from "@/features/orders";
import { getErrorCode, getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";
import { useGuestCart } from "@/stores/cart";
import { useLastAddress } from "@/stores/lastAddress";

export default function CheckoutScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: user, isPending: userPending } = useMe();
  const { data: addresses, isPending: addrPending } = useAddresses();
  const [chosenId, setAddressId] = useState<string | null>(null);
  const lastAdded = useLastAddress((s) => s.id);
  const [note, setNote] = useState("");
  // Сонголт: хэрэглэгч сонгосон → шинээр нэмсэн → үндсэн → эхнийх
  const has = (id: string | null) => !!id && !!addresses?.some((a) => a.id === id);
  const addressId = has(chosenId) ? chosenId : has(lastAdded) ? lastAdded : ((addresses?.find((a) => a.isDefault) ?? addresses?.[0])?.id ?? null);
  const selected = addresses?.find((a) => a.id === addressId);
  const { cart, isLoading, refetch } = useCart({ city: selected?.city });
  const couponCode = useGuestCart((s) => s.couponCode);
  const setCoupon = useGuestCart((s) => s.setCoupon);
  const create = useCreateOrder();
  const { data: methods, isPending: methodsPending } = usePaymentMethods();
  const [chosenMethod, setMethod] = useState<PaymentMethod>("QPAY");
  // Тохиргоонд сонгосон хэрэгсэл унтраалттай бол эхний боломжит хэрэгсэл
  const method = !methods?.length || methods.some((m) => m.method === chosenMethod) ? chosenMethod : methods[0]!.method;
  const [typedPhone, setStorepayPhone] = useState<string | null>(null);
  // StorePay-ийн утсыг анхнаасаа хүргэлтийн утсаар бөглөнө
  const storepayPhone = typedPhone ?? (selected?.phone ?? "").replace(/\D/g, "").slice(-8);

  if (userPending) return <Loading />;
  if (!user) return <Redirect href={{ pathname: "/login", params: { next: "/checkout" } }} />;
  if (!isLoading && cart && cart.items.length === 0 && !create.isSuccess) return <Redirect href="/cart" />;

  const storepayInvalid = method === "STOREPAY" && storepayPhone.length !== 8;

  const submit = () => {
    if (!addressId) return toast.error("Хүргэлтийн хаяг сонгоно уу");
    if (storepayInvalid) return toast.error("StorePay-д бүртгэлтэй 8 оронтой утасны дугаараа оруулна уу");
    create.mutate(
      {
        addressId,
        note: note || undefined,
        couponCode: cart?.coupon?.code,
        paymentMethod: method,
        paymentPhone: method === "STOREPAY" ? storepayPhone : undefined,
      },
      {
        onSuccess: (data) => {
          setCoupon(null);
          if (data.paymentError) toast.error(data.paymentError);
          router.replace({ pathname: "/orders/[orderNumber]", params: { orderNumber: data.order.orderNumber, pay: "1" } });
        },
        onError: (err) => {
          const code = getErrorCode(err);
          toast.error(getErrorMessage(err));
          if (code === "CART_CHANGED" || code === "OUT_OF_STOCK") router.back();
          else void refetch();
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.canvas }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        {/* Хаяг */}
        <View style={styles.sectionHead}>
          <Txt variant="title">Хүргэлтийн хаяг</Txt>
          {addresses && addresses.length > 0 ? (
            <Button title="Шинэ" icon={Plus} size="sm" variant="ghost" onPress={() => router.push("/addresses/edit")} />
          ) : null}
        </View>
        {addrPending ? (
          <Skeleton style={{ height: 96, borderRadius: radius.lg }} />
        ) : addresses?.length === 0 ? (
          <Pressable onPress={() => router.push("/addresses/edit")} style={[styles.addAddress, { borderColor: c.line }]} accessibilityRole="button">
            <MapPin size={26} color={c.muted} />
            <Txt style={{ fontWeight: "600", marginTop: 8 }}>Хүргэлтийн хаяг нэмэх</Txt>
            <Txt variant="small" tone="muted" style={{ textAlign: "center", marginTop: 2 }}>
              Хаягаа нэг удаа нэмэхэд дараагийн захиалгад хадгалагдана
            </Txt>
          </Pressable>
        ) : (
          <View style={{ gap: 10 }} accessibilityRole="radiogroup">
            {addresses?.map((a) => {
              const active = a.id === addressId;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setAddressId(a.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  style={[styles.address, { borderColor: active ? c.ink : c.line, borderWidth: active ? 2 : 1 }]}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Txt style={{ fontWeight: "600" }}>{a.label || a.city}</Txt>
                    <View style={[styles.radio, { borderColor: active ? c.ink : c.line }]}>{active ? <View style={[styles.radioDot, { backgroundColor: c.ink }]} /> : null}</View>
                  </View>
                  <Txt variant="small" tone="muted" style={{ marginTop: 4 }}>
                    {a.city}, {a.district}
                    {a.khoroo ? `, ${a.khoroo}` : ""}, {a.detail}
                  </Txt>
                  <Txt variant="small" style={{ marginTop: 4 }}>
                    {a.fullName}, {formatPhone(a.phone)}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Тэмдэглэл */}
        <Field label="Нэмэлт тэмдэглэл" optional style={{ marginTop: 26 }}>
          <Input value={note} onChangeText={setNote} multiline maxLength={500} placeholder="Жишээ: орцны код 1234, оройн 18 цагаас хойш" accessibilityLabel="Нэмэлт тэмдэглэл" />
        </Field>

        {/* Төлбөр */}
        <Txt variant="title" style={{ marginTop: 26, marginBottom: 12 }}>
          Төлбөрийн хэрэгсэл
        </Txt>
        {methodsPending ? <Skeleton style={{ height: 160, borderRadius: radius.lg }} /> : <PaymentMethodPicker methods={methods ?? []} value={method} onChange={setMethod} />}
        {method === "STOREPAY" ? (
          <Field label="StorePay-д бүртгэлтэй утас" hint="Энэ дугаарын StorePay апп руу хүсэлт очно" style={{ marginTop: 14 }}>
            <Input
              value={storepayPhone}
              onChangeText={(t) => setStorepayPhone(t.replace(/\D/g, "").slice(0, 8))}
              keyboardType="number-pad"
              maxLength={8}
              invalid={storepayInvalid}
              accessibilityLabel="StorePay утас"
            />
          </Field>
        ) : null}
        {method === "BANK_TRANSFER" ? (
          <Txt variant="small" tone="muted" style={{ marginTop: 10 }}>
            Захиалга хийсний дараа дансны мэдээлэл гарна. 24 цагийн дотор шилжүүлээгүй бол захиалга цуцлагдана.
          </Txt>
        ) : null}

        {/* Дүн */}
        <Card style={{ marginTop: 26 }}>
          <Txt variant="title">Таны захиалга</Txt>
          {isLoading || !cart ? (
            <Skeleton style={{ height: 120, marginTop: 12 }} />
          ) : (
            <>
              <View style={{ marginTop: 12, gap: 12 }}>
                {cart.items.map((i) => (
                  <View key={i.variantId} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View style={[styles.thumb, { backgroundColor: c.canvas }]}>
                      {i.image ? <Image source={assetUrl(i.image.url)} contentFit="contain" style={{ width: 42, height: 42 }} /> : null}
                      <View style={[styles.qty, { backgroundColor: c.ink }]}>
                        <Text style={{ color: c.canvas, fontSize: 11, fontWeight: "700" }}>{i.billableQuantity}</Text>
                      </View>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt numberOfLines={1} variant="small" style={{ fontWeight: "500" }}>
                        {i.name}
                      </Txt>
                      <Txt numberOfLines={1} variant="caption" tone="muted">
                        {i.variantName}
                      </Txt>
                    </View>
                    <Txt variant="small" style={{ fontVariant: ["tabular-nums"] }}>
                      {formatMNT(i.lineTotal)}
                    </Txt>
                  </View>
                ))}
              </View>
              <Divider style={{ marginVertical: 12 }} />
              <Row label="Барааны үнэ" value={formatMNT(cart.subtotal)} />
              {cart.discount > 0 ? <Row label={`Хөнгөлөлт (${cart.coupon?.code})`} value={`−${formatMNT(cart.discount)}`} tone="success" /> : null}
              <Row label={`Хүргэлт${selected ? ` (${selected.city})` : ""}`} value={cart.shippingFee === 0 ? "Үнэгүй" : formatMNT(cart.shippingFee)} />
              <Divider style={{ marginVertical: 8 }} />
              <Row label="Нийт" value={formatMNT(cart.total)} strong />
              {couponCode && !cart.coupon ? (
                <Txt variant="caption" tone="sale">
                  {cart.couponError}
                </Txt>
              ) : null}
            </>
          )}
        </Card>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 }}>
          <Lock size={13} color={c.muted} />
          <Txt variant="caption" tone="muted" style={{ textAlign: "center" }}>
            Үнийг сервер тооцоолж, төлбөрийг төлбөрийн системээс шууд баталгаажуулна
          </Txt>
        </View>
      </ScrollView>

      <View style={[styles.bar, { backgroundColor: c.canvas, borderColor: c.line, paddingBottom: insets.bottom + 12 }]}>
        {cart && !cart.canCheckout ? (
          <Txt variant="small" tone="sale" style={{ textAlign: "center", marginBottom: 8 }}>
            Сагсанд асуудалтай бараа байна — сагс руу буцна уу
          </Txt>
        ) : null}
        <Button
          size="lg"
          title={cart ? (method === "BANK_TRANSFER" ? "Захиалга баталгаажуулах" : `${PAYMENT_METHOD_INFO[method].action} · ${formatMNT(cart.total)}`) : "Ачаалж байна"}
          disabled={!cart?.canCheckout || !addressId || storepayInvalid}
          loading={create.isPending}
          onPress={submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12, minHeight: 36 },
  addAddress: { borderWidth: 1.5, borderStyle: "dashed", borderRadius: radius.lg, padding: 24, alignItems: "center" },
  address: { borderRadius: radius.lg, padding: 14 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 9, height: 9, borderRadius: 5 },
  thumb: { width: 52, height: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  qty: { position: "absolute", top: -5, right: -5, minWidth: 19, height: 19, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
