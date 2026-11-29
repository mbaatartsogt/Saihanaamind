import type { PaymentMethod, PaymentMethodOption } from "@volt/shared";
import { CalendarClock, CreditCard, Landmark, QrCode, Smartphone, Wallet, type LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { radius, useTheme } from "@/lib/theme";
import { Badge, Txt } from "./ui";

/** Хэрэгсэл бүрийн тэмдэг — вэбтэй ижил өнгө + дүрс (брэндийн лого ашиглахгүй) */
export const METHOD_MARK: Record<PaymentMethod, { icon: LucideIcon; bg: string; fg: string }> = {
  QPAY: { icon: QrCode, bg: "#0057b8", fg: "#fff" },
  SOCIALPAY: { icon: Smartphone, bg: "#2b2f86", fg: "#fff" },
  CARD: { icon: CreditCard, bg: "#15171c", fg: "#fff" },
  MONPAY: { icon: Wallet, bg: "#e5004b", fg: "#fff" },
  STOREPAY: { icon: CalendarClock, bg: "#7a3cf0", fg: "#fff" },
  BANK_TRANSFER: { icon: Landmark, bg: "#e9ebf0", fg: "#15171c" },
};

export function MethodMark({ method, size = 40 }: { method: PaymentMethod; size?: number }) {
  const m = METHOD_MARK[method];
  const Icon = m.icon;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.26, backgroundColor: m.bg, alignItems: "center", justifyContent: "center" }}>
      <Icon size={size * 0.5} color={m.fg} />
    </View>
  );
}

export function PaymentMethodPicker({
  methods,
  value,
  onChange,
  disabled,
}: {
  methods: PaymentMethodOption[];
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  disabled?: boolean;
}) {
  const { c } = useTheme();
  if (methods.length === 0) {
    return (
      <Txt tone="sale" variant="small">
        Төлбөрийн хэрэгсэл тохируулагдаагүй байна. Дэлгүүртэй холбогдоно уу.
      </Txt>
    );
  }
  return (
    <View style={{ gap: 10 }} accessibilityRole="radiogroup">
      {methods.map((m) => {
        const active = m.method === value;
        return (
          <Pressable
            key={m.method}
            onPress={() => onChange(m.method)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled }}
            accessibilityLabel={`${m.label}. ${m.description}`}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 14,
              borderRadius: radius.lg,
              borderWidth: active ? 2 : 1,
              borderColor: active ? c.ink : c.line,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <MethodMark method={m.method} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Txt style={{ fontWeight: "600" }}>{m.label}</Txt>
                {m.mock ? <Badge label="Туршилт" tone="warning" /> : null}
              </View>
              <Txt variant="small" tone="muted">
                {m.description}
              </Txt>
            </View>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: active ? c.ink : c.line, alignItems: "center", justifyContent: "center" }}>
              {active ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.ink }} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
