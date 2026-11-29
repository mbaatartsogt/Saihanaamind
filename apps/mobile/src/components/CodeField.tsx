import type { ContactChannel, SendOtpResponse } from "@volt/shared";
import { useEffect, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { radius, useTheme } from "@/lib/theme";
import { Txt } from "./ui";

/** SMS / имэйлээр ирсэн 6 оронтой код — iOS/Android SMS-ээс автоматаар санал болгоно */
export function CodeField({
  value,
  onChange,
  onComplete,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  error?: string;
}) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <TextInput
        value={value}
        onChangeText={(t) => {
          const v = t.replace(/\D/g, "").slice(0, 6);
          onChange(v);
          if (v.length === 6) onComplete?.(v);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        autoFocus
        accessibilityLabel="Баталгаажуулах код"
        placeholder="••••••"
        placeholderTextColor={c.muted}
        style={{
          height: 60,
          borderRadius: radius.lg,
          borderWidth: 1.5,
          borderColor: error ? c.sale : value.length === 6 ? c.ink : c.line,
          color: c.ink,
          fontSize: 28,
          fontWeight: "700",
          letterSpacing: 14,
          textAlign: "center",
          fontVariant: ["tabular-nums"],
        }}
      />
      {error ? (
        <Txt variant="small" tone="sale" accessibilityRole="alert">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

/** "Код илгээлээ" мэдээлэл + дахин авах тоолуур + (хөгжүүлэлтэд) туршилтын код */
export function SentInfo({
  sent,
  channel,
  onResend,
  resending,
  onUseDevCode,
}: {
  sent: SendOtpResponse;
  channel: ContactChannel;
  onResend: () => void;
  resending?: boolean;
  onUseDevCode: (code: string) => void;
}) {
  const { c } = useTheme();
  const [left, setLeft] = useState(sent.resendInSeconds);
  useEffect(() => {
    const end = Date.now() + sent.resendInSeconds * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [sent]);

  return (
    <View style={{ gap: 10 }}>
      <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: 14 }}>
        <Txt>
          {channel === "phone" ? "SMS-ээр" : "Имэйлээр"} 6 оронтой код илгээлээ: <Txt style={{ fontWeight: "700" }}>{sent.sentTo}</Txt>
        </Txt>
      </View>
      {sent.devCode ? (
        <Pressable onPress={() => onUseDevCode(sent.devCode!)} style={{ borderWidth: 1, borderStyle: "dashed", borderColor: c.warning, borderRadius: radius.md, padding: 10 }}>
          <Txt variant="small">
            <Txt variant="small" tone="warning" style={{ fontWeight: "700" }}>
              Туршилтын горим:
            </Txt>{" "}
            код {sent.devCode} (дарж бөглөх)
          </Txt>
        </Pressable>
      ) : null}
      <View style={{ alignItems: "center" }}>
        {left > 0 ? (
          <Txt variant="small" tone="muted">
            {left} секундын дараа дахин код авна
          </Txt>
        ) : (
          <Pressable onPress={onResend} disabled={resending} hitSlop={8} accessibilityRole="button">
            <Txt variant="small" tone="volt" style={{ fontWeight: "600" }}>
              {resending ? "Илгээж байна…" : "Дахин код авах"}
            </Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Сувгийн сонголт: утас / имэйл */
export function ChannelSwitch({ value, onChange }: { value: ContactChannel; onChange: (c: ContactChannel) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: c.surface, borderRadius: radius.md, padding: 4 }} accessibilityRole="radiogroup">
      {(["phone", "email"] as const).map((ch) => {
        const on = ch === value;
        return (
          <Pressable
            key={ch}
            onPress={() => onChange(ch)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={{ flex: 1, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.canvas : "transparent" }}
          >
            <Txt style={{ fontWeight: on ? "600" : "500" }} tone={on ? "ink" : "muted"}>
              {ch === "phone" ? "Утасны дугаар" : "Имэйл"}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
