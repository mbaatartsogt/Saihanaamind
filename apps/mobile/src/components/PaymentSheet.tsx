import { useQueryClient } from "@tanstack/react-query";
import { formatMNT, PAYMENT_METHOD_INFO, type BankLink, type OrderDto, type PaymentDto, type PaymentMethod } from "@volt/shared";
import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { ArrowLeft, Check, Clock, Copy, ExternalLink, RefreshCw, Smartphone } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useMe } from "@/features/auth";
import { orderKey, useChangePaymentMethod, useMockPay, usePaymentMethods, usePaymentStatus, useRegenerateInvoice } from "@/features/orders";
import { getErrorMessage } from "@/lib/api";
import { radius, useTheme } from "@/lib/theme";
import { MethodMark, PaymentMethodPicker } from "./PaymentMethodPicker";
import { toast } from "./Toast";
import { Button, Field, IconButton, Input, Sheet, Txt } from "./ui";

function useCountdown(expiresAt: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!expiresAt) return { left: 0, label: "--:--" };
  const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  const h = Math.floor(left / 3600);
  const label =
    h >= 1 ? `${h} цаг ${String(Math.floor((left % 3600) / 60)).padStart(2, "0")} мин` : `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  return { left, label };
}

/** Банкны апп нээх (QPay deeplink). Суулгаагүй бол мэдэгдэнэ. */
async function openBankApp(link: string) {
  try {
    await Linking.openURL(link);
  } catch {
    toast.error("Энэ банкны апп таны утсанд суугаагүй байна", { description: "QR кодыг өөр утсаар уншуулах эсвэл өөр банк сонгоно уу" });
  }
}

function BankButton({ bank }: { bank: BankLink }) {
  const { c } = useTheme();
  const initials = bank.name.replace(/bank|банк/gi, "").trim().slice(0, 2).toUpperCase();
  return (
    <Pressable
      onPress={() => openBankApp(bank.link)}
      accessibilityRole="button"
      accessibilityLabel={`${bank.description || bank.name} апп-аар төлөх`}
      style={({ pressed }) => [styles.bank, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.bankLogo, { backgroundColor: c.surface }]}>
        {bank.logo ? <Image source={bank.logo} style={{ width: 52, height: 52 }} contentFit="cover" /> : <Text style={{ color: c.ink, fontWeight: "700" }}>{initials}</Text>}
      </View>
      <Txt variant="caption" tone="muted" numberOfLines={2} style={{ textAlign: "center" }}>
        {bank.description || bank.name}
      </Txt>
    </Pressable>
  );
}

function CopyRow({ label, value, display }: { label: string; value: string; display?: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.copyRow, { borderColor: c.line }]}>
      <View style={{ flex: 1 }}>
        <Txt variant="caption" tone="muted">
          {label}
        </Txt>
        <Txt style={{ fontWeight: "600", fontVariant: ["tabular-nums"] }}>{display ?? value}</Txt>
      </View>
      <Button
        title="Хуулах"
        icon={Copy}
        size="sm"
        variant="outline"
        accessibilityLabel={`${label} хуулах`}
        onPress={async () => {
          await Clipboard.setStringAsync(value);
          toast.success(`${label} хуулагдлаа`);
        }}
      />
    </View>
  );
}

function Qr({ payment, alt }: { payment: PaymentDto; alt: string }) {
  const { c } = useTheme();
  if (payment.qrImage) {
    return (
      <View style={{ alignItems: "center" }}>
        <View style={[styles.qrBox, { borderColor: c.line }]}>
          <Image source={`data:image/png;base64,${payment.qrImage}`} accessibilityLabel={alt} style={{ width: 200, height: 200 }} contentFit="contain" />
        </View>
      </View>
    );
  }
  if (payment.qrText) {
    return (
      <Text selectable style={{ fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }), fontSize: 11, color: c.ink, backgroundColor: c.surface, padding: 12, borderRadius: radius.md }}>
        {payment.qrText}
      </Text>
    );
  }
  return null;
}

/** Сонгосон хэрэгслээс хамаарсан заавар (вэбийн PaymentBody-той ижил, утсанд тохируулсан) */
function PaymentBody({ order, payment, onReturned }: { order: OrderDto; payment: PaymentDto; onReturned: () => void }) {
  const { c } = useTheme();
  const m = payment.method;

  if (m === "QPAY") {
    return (
      <View style={{ gap: 16 }}>
        {payment.deeplinks.length > 0 ? (
          <View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <Smartphone size={16} color={c.muted} />
              <Txt variant="label">Банкны аппаа сонгоно уу</Txt>
            </View>
            <View style={styles.bankGrid}>
              {payment.deeplinks.map((b) => (
                <BankButton key={b.name + b.link} bank={b} />
              ))}
            </View>
          </View>
        ) : null}
        <View style={{ alignItems: "center", gap: 8 }}>
          <Txt variant="small" tone="muted">
            Эсвэл өөр утасны банкны аппаар QR уншуулна
          </Txt>
          <Qr payment={payment} alt="QPay QR код" />
          {payment.shortUrl ? <Button title="QPay холбоосоор төлөх" variant="ghost" size="sm" icon={ExternalLink} onPress={() => WebBrowser.openBrowserAsync(payment.shortUrl!)} /> : null}
        </View>
      </View>
    );
  }

  if (m === "MONPAY") {
    return (
      <View style={{ gap: 12 }}>
        {payment.deeplinks[0] ? <Button title="MonPay апп нээх" icon={Smartphone} size="lg" onPress={() => openBankApp(payment.deeplinks[0]!.link)} /> : null}
        <Qr payment={payment} alt="MonPay QR код" />
        <Txt variant="small" tone="muted" style={{ textAlign: "center" }}>
          MonPay аппаа нээгээд «QR уншуулах» хэсгээр энэ кодыг уншуулна. Өөр утсанд MonPay байвал түүгээр уншуулахад хялбар.
        </Txt>
      </View>
    );
  }

  if (m === "CARD" || m === "SOCIALPAY") {
    const social = m === "SOCIALPAY";
    const openPage = async () => {
      if (!payment.redirectUrl) return;
      // Голомтын хуудас → амжилттай бол saihanaamind://orders/... руу буцаж, цонх автоматаар хаагдана
      await WebBrowser.openAuthSessionAsync(payment.redirectUrl, Linking.createURL("orders")).catch(() => undefined);
      onReturned();
    };
    return (
      <View style={{ gap: 12 }}>
        {social && payment.deeplinks[0] ? <Button title="SocialPay апп нээх" icon={Smartphone} size="lg" onPress={() => openBankApp(payment.deeplinks[0]!.link)} /> : null}
        {payment.redirectUrl ? (
          <Button title={social ? "SocialPay хуудсаар төлөх" : "Картаар төлөх"} icon={ExternalLink} size="lg" variant={social ? "outline" : "ink"} onPress={openPage} />
        ) : social ? (
          <Qr payment={payment} alt="SocialPay QR код" />
        ) : null}
        <Txt variant="small" tone="muted" style={{ textAlign: "center" }}>
          {social
            ? "Голомт банкны аюулгүй хуудсанд SocialPay-ээр баталгаажуулна. Төлсний дараа апп руу автоматаар буцна."
            : "Голомт банкны аюулгүй хуудсанд картын мэдээллээ оруулна. Бид таны картын мэдээллийг хадгалахгүй."}
        </Txt>
      </View>
    );
  }

  if (m === "STOREPAY") {
    return (
      <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: 16, gap: 8 }}>
        <Txt style={{ fontWeight: "600" }}>StorePay аппдаа баталгаажуулна уу</Txt>
        <Txt variant="small" tone="muted">
          1. <Txt variant="small">{payment.appPhone ?? order.shipping.phone}</Txt> дугаартай StorePay аппаа нээнэ
        </Txt>
        <Txt variant="small" tone="muted">
          2. Ирсэн худалдан авалтын хүсэлтийг шалгаж баталгаажуулна
        </Txt>
        <Txt variant="small" tone="muted">
          3. Баталгаажмагц энэ цонх автоматаар шинэчлэгдэнэ
        </Txt>
        <Txt variant="caption" tone="muted" style={{ marginTop: 4 }}>
          {formatMNT(payment.amount)}-ийг 4 хувааж, 2 долоо хоног тутам төлнө. Нөхцөлийг StorePay апп дээрээс харна уу.
        </Txt>
      </View>
    );
  }

  // BANK_TRANSFER
  const bank = payment.bank;
  return (
    <View>
      {bank ? (
        <View style={[styles.bankBox, { borderColor: c.line }]}>
          <View style={[styles.copyRow, { borderColor: c.line, borderTopWidth: 0 }]}>
            <View>
              <Txt variant="caption" tone="muted">
                Банк
              </Txt>
              <Txt style={{ fontWeight: "600" }}>{bank.bankName}</Txt>
            </View>
          </View>
          <CopyRow label="Дансны дугаар" value={bank.accountNumber.replace(/\s/g, "")} display={bank.accountNumber} />
          <View style={[styles.copyRow, { borderColor: c.line }]}>
            <View>
              <Txt variant="caption" tone="muted">
                Хүлээн авагч
              </Txt>
              <Txt style={{ fontWeight: "600" }}>{bank.accountName}</Txt>
            </View>
          </View>
          <CopyRow label="Дүн" value={String(payment.amount)} display={formatMNT(payment.amount)} />
          <CopyRow label="Гүйлгээний утга" value={bank.reference} />
        </View>
      ) : null}
      <View style={{ marginTop: 12, backgroundColor: c.warningSoft, borderRadius: radius.md, padding: 12 }}>
        <Txt variant="small">
          Гүйлгээний утгад заавал <Txt variant="small" style={{ fontWeight: "700" }}>{bank?.reference ?? order.orderNumber}</Txt> гэж бичнэ үү. Бид хуулгаас шалгаж баталгаажуулмагц захиалга идэвхжинэ.
        </Txt>
      </View>
    </View>
  );
}

/** Төлбөрийн цонх — 3 секунд тутам төлөв шалгана, өөр хэрэгсэл рүү сольж болно */
export function PaymentSheet({ order, open, onClose }: { order: OrderDto; open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const qc = useQueryClient();
  const payment = order.payment;
  const status = usePaymentStatus(order.orderNumber, open && order.status === "PENDING");
  const regenerate = useRegenerateInvoice(order.orderNumber);
  const change = useChangePaymentMethod(order.orderNumber);
  const mockPay = useMockPay(order.orderNumber);
  const { data: methods } = usePaymentMethods();
  const { data: me } = useMe();
  const { left, label } = useCountdown(payment?.expiresAt);
  const [choosing, setChoosing] = useState(false);
  const [nextMethod, setNextMethod] = useState<PaymentMethod>(order.paymentMethod);
  const [phone, setPhone] = useState("");

  const method = payment?.method ?? order.paymentMethod;
  const info = PAYMENT_METHOD_INFO[method];
  const paid = order.status === "PAID" || status.data?.orderStatus === "PAID" || status.data?.paymentStatus === "PAID";
  const cancelled = !paid && (order.status === "CANCELLED" || status.data?.orderStatus === "CANCELLED");
  const expired = !paid && !cancelled && (!payment || payment.status !== "PENDING" || left === 0);

  // Төлөв өөрчлөгдвөл захиалгыг шинэчилнэ
  const serverStatus = status.data?.orderStatus;
  useEffect(() => {
    if (serverStatus && serverStatus !== order.status) {
      qc.invalidateQueries({ queryKey: orderKey(order.orderNumber) });
      qc.invalidateQueries({ queryKey: ["orders", "list"] });
    }
  }, [serverStatus, order.status, order.orderNumber, qc]);

  const vibrated = useRef(false);
  useEffect(() => {
    if (paid && open && !vibrated.current && Platform.OS !== "web") {
      vibrated.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  }, [paid, open]);

  const openChooser = () => {
    setNextMethod(method);
    setPhone((payment?.appPhone ?? order.shipping.phone ?? me?.phone ?? "").replace(/\D/g, "").slice(-8));
    setChoosing(true);
  };

  const applyChange = () =>
    change.mutate(
      { method: nextMethod, paymentPhone: nextMethod === "STOREPAY" ? phone : undefined },
      {
        onSuccess: () => {
          setChoosing(false);
          toast.success(`${PAYMENT_METHOD_INFO[nextMethod].label} сонгогдлоо`);
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  const recheck = () => {
    void status.refetch();
    qc.invalidateQueries({ queryKey: orderKey(order.orderNumber) });
  };

  const waitingText = method === "BANK_TRANSFER" ? "Шилжүүлэг хүлээж байна" : method === "STOREPAY" ? "Баталгаажуулалт хүлээж байна" : "Төлбөр хүлээж байна";

  return (
    <Sheet
      open={open}
      onClose={() => {
        setChoosing(false);
        onClose();
      }}
    >
      <View style={styles.head}>
        {choosing ? <IconButton icon={ArrowLeft} label="Буцах" onPress={() => setChoosing(false)} size={34} /> : <MethodMark method={method} size={34} />}
        <Txt variant="title" style={{ flex: 1 }}>
          {choosing ? "Төлбөрийн хэрэгсэл солих" : info.action}
        </Txt>
      </View>

      <View style={{ alignItems: "center", marginTop: 8 }}>
        <Txt variant="small" tone="muted">
          Захиалга {order.orderNumber}
        </Txt>
        <Text style={{ color: c.ink, fontSize: 32, fontWeight: "700", letterSpacing: -1, fontVariant: ["tabular-nums"] }}>{formatMNT(order.total)}</Text>
      </View>

      {paid ? (
        <View style={{ alignItems: "center", paddingVertical: 28 }} accessibilityLiveRegion="polite">
          <View style={[styles.success, { backgroundColor: c.success }]}>
            <Check size={40} color="#fff" strokeWidth={2.6} />
          </View>
          <Txt variant="heading" style={{ marginTop: 18 }}>
            Төлбөр амжилттай
          </Txt>
          <Txt tone="muted" style={{ textAlign: "center", marginTop: 4 }}>
            Таны захиалгыг хүлээн авлаа. Бэлтгэж эхэлмэгц мэдэгдэнэ.
          </Txt>
          <Button
            title="Захиалгаа харах"
            onPress={() => {
              setChoosing(false);
              onClose();
            }}
            full
            style={{ marginTop: 24 }}
          />
        </View>
      ) : cancelled ? (
        <View style={{ alignItems: "center", paddingVertical: 28, gap: 4 }}>
          <Txt variant="title">Захиалга цуцлагдсан</Txt>
          <Txt tone="muted" style={{ textAlign: "center" }}>
            Төлбөрийн хугацаа дууссан эсвэл цуцлагдсан тул нөөцөд буцаагдлаа. Сагснаас дахин захиална уу.
          </Txt>
        </View>
      ) : choosing ? (
        <View style={{ marginTop: 18, gap: 14 }}>
          <PaymentMethodPicker methods={methods ?? []} value={nextMethod} onChange={setNextMethod} disabled={change.isPending} />
          {nextMethod === "STOREPAY" ? (
            <Field label="StorePay-д бүртгэлтэй утас">
              <Input value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 8))} keyboardType="number-pad" maxLength={8} accessibilityLabel="StorePay утас" />
            </Field>
          ) : null}
          <Button title={PAYMENT_METHOD_INFO[nextMethod].action} size="lg" loading={change.isPending} disabled={nextMethod === "STOREPAY" && phone.length !== 8} onPress={applyChange} />
        </View>
      ) : expired || !payment ? (
        <View style={{ alignItems: "center", paddingVertical: 24 }}>
          <Clock size={38} color={c.muted} strokeWidth={1.5} />
          <Txt variant="title" style={{ marginTop: 12 }}>
            {payment ? "Нэхэмжлэхийн хугацаа дууссан" : "Нэхэмжлэх үүсээгүй байна"}
          </Txt>
          <Txt tone="muted" style={{ marginTop: 4 }}>
            Дахин үүсгэх эсвэл өөр хэрэгслээр төлнө үү.
          </Txt>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
            <Button title="Дахин үүсгэх" icon={RefreshCw} loading={regenerate.isPending} onPress={() => regenerate.mutate(undefined, { onError: (e) => toast.error(getErrorMessage(e)) })} />
            <Button title="Өөр хэрэгсэл" variant="outline" onPress={openChooser} />
          </View>
        </View>
      ) : (
        <View style={{ marginTop: 18 }}>
          <PaymentBody order={order} payment={payment} onReturned={recheck} />

          <View style={[styles.waiting, { backgroundColor: c.surface }]} accessibilityLiveRegion="polite">
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator size="small" color={c.volt} />
              <Txt variant="small">{waitingText}</Txt>
            </View>
            <Txt variant="small" tone={left < 120 ? "sale" : "muted"} style={{ fontWeight: left < 120 ? "700" : "400", fontVariant: ["tabular-nums"] }}>
              {label}
            </Txt>
          </View>

          <View style={{ flexDirection: "row", justifyContent: "center", gap: 4, marginTop: 6 }}>
            <Button title="Төлсөн, шалгах" variant="ghost" size="sm" onPress={recheck} />
            <Button title="Өөр хэрэгслээр төлөх" variant="ghost" size="sm" onPress={openChooser} />
          </View>

          {payment.mock ? (
            <View style={[styles.mock, { borderColor: c.warning }]}>
              <Txt variant="label" tone="warning">
                Туршилтын горим
              </Txt>
              <Txt variant="caption" tone="muted" style={{ marginTop: 4 }}>
                {method === "BANK_TRANSFER"
                  ? "Дэлгүүрийн дансны мэдээлэл тохируулаагүй тул жишээ данс харуулж байна."
                  : `${info.label}-тэй гэрээний эрх тохируулаагүй тул жинхэнэ мөнгө шилжихгүй.`}
              </Txt>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <Button title="Төлсөн болгох" size="sm" variant="ink" loading={mockPay.isPending} onPress={() => mockPay.mutate(undefined, { onError: (e) => toast.error(getErrorMessage(e)) })} />
                {method !== "STOREPAY" && method !== "BANK_TRANSFER" ? (
                  <Button
                    title="Дутуу төлөх (₮1,000)"
                    size="sm"
                    variant="outline"
                    disabled={mockPay.isPending}
                    onPress={() =>
                      mockPay.mutate(1000, {
                        onSuccess: () => toast.error("Дутуу төлөлт — захиалга баталгаажаагүй (AMOUNT_MISMATCH)"),
                        onError: (e) => toast.error(getErrorMessage(e)),
                      })
                    }
                  />
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 12 },
  bankGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: 12 },
  bank: { width: "25%", alignItems: "center", gap: 6, paddingHorizontal: 2 },
  bankLogo: { width: 52, height: 52, borderRadius: 15, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  qrBox: { padding: 10, borderRadius: radius.lg, borderWidth: 1, backgroundColor: "#fff" },
  copyRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  bankBox: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: 14 },
  waiting: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  mock: { marginTop: 14, borderWidth: 1, borderStyle: "dashed", borderRadius: radius.lg, padding: 14 },
  success: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
});
