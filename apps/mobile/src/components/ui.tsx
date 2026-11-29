import type { LucideIcon } from "lucide-react-native";
import { Minus, Plus, Star, X } from "lucide-react-native";
import { forwardRef, useEffect, useState, type ComponentRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatMNT } from "@volt/shared";
import { font, radius, useTheme } from "@/lib/theme";

// ───────────── Текст ─────────────

type TxtVariant = "body" | "small" | "caption" | "title" | "heading" | "display" | "label";
const VARIANTS: Record<TxtVariant, TextStyle> = {
  display: { fontSize: font.xxl, fontWeight: "700", letterSpacing: -0.8 },
  heading: { fontSize: font.xl, fontWeight: "700", letterSpacing: -0.5 },
  title: { fontSize: font.md, fontWeight: "600", letterSpacing: -0.2 },
  body: { fontSize: font.base, lineHeight: 21 },
  label: { fontSize: font.sm, fontWeight: "600" },
  small: { fontSize: font.sm, lineHeight: 18 },
  caption: { fontSize: font.xs, lineHeight: 16 },
};

export function Txt({
  variant = "body",
  tone = "ink",
  style,
  ...props
}: TextProps & { variant?: TxtVariant; tone?: "ink" | "muted" | "volt" | "sale" | "success" | "warning" | "inverse" }) {
  const { c } = useTheme();
  const color = { ink: c.ink, muted: c.muted, volt: c.volt, sale: c.sale, success: c.success, warning: c.warning, inverse: c.canvas }[tone];
  return <Text {...props} style={[VARIANTS[variant], { color }, style]} />;
}

// ───────────── Товч ─────────────

type ButtonVariant = "primary" | "ink" | "outline" | "ghost" | "danger" | "soft";

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon: Icon,
  loading,
  disabled,
  style,
  full,
  accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.volt, fg: c.voltInk },
    ink: { bg: c.ink, fg: c.canvas },
    outline: { bg: "transparent", fg: c.ink, border: c.line },
    ghost: { bg: "transparent", fg: c.ink },
    danger: { bg: c.saleSoft, fg: c.sale },
    soft: { bg: c.surface, fg: c.ink },
  };
  const p = palette[variant];
  const h = size === "lg" ? 54 : size === "sm" ? 36 : 46;
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={({ pressed }) => [
        {
          height: h,
          paddingHorizontal: size === "sm" ? 14 : 16,
          borderRadius: radius.full,
          backgroundColor: p.bg,
          borderWidth: p.border ? 1 : 0,
          borderColor: p.border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: off ? 0.5 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          alignSelf: full ? "stretch" : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} size="small" />
      ) : Icon ? (
        <Icon size={size === "sm" ? 16 : 18} color={p.fg} strokeWidth={2} />
      ) : null}
      <Text style={{ color: p.fg, fontSize: size === "sm" ? 13.5 : size === "lg" ? 16.5 : 15, fontWeight: "600" }} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  label,
  size = 40,
  tone = "surface",
  color,
  badge,
  style,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  label: string;
  size?: number;
  tone?: "surface" | "canvas" | "none" | "glass";
  color?: string;
  badge?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = { surface: c.surface, canvas: c.canvas, none: "transparent", glass: "rgba(255,255,255,0.9)" }[tone];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Icon size={Math.round(size * 0.48)} color={color ?? (tone === "glass" ? "#15171c" : c.ink)} strokeWidth={1.9} />
      {badge ? (
        <View style={[styles.badge, { backgroundColor: c.volt, borderColor: c.canvas }]}>
          <Text style={{ color: c.voltInk, fontSize: 10.5, fontWeight: "700" }}>{badge > 99 ? "99+" : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// ───────────── Талбар ─────────────

export const Input = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { invalid?: boolean; multiline?: boolean }>(function Input(
  { invalid, style, multiline, ...props },
  ref,
) {
  const { c } = useTheme();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={c.muted}
      multiline={multiline}
      {...props}
      style={[
        {
          minHeight: multiline ? 92 : 50,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: invalid ? c.sale : c.line,
          backgroundColor: c.canvas,
          color: c.ink,
          paddingHorizontal: 14,
          paddingTop: multiline ? 12 : 0,
          fontSize: 16,
          textAlignVertical: multiline ? "top" : "center",
        },
        style,
      ]}
    />
  );
});

export function Field({
  label,
  error,
  hint,
  optional,
  children,
  style,
}: {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Txt variant="label">{label}</Txt>
        {optional ? (
          <Txt variant="caption" tone="muted">
            заавал биш
          </Txt>
        ) : null}
      </View>
      {children}
      {error ? (
        <Txt variant="small" tone="sale" accessibilityRole="alert">
          {error}
        </Txt>
      ) : hint ? (
        <Txt variant="caption" tone="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

// ───────────── Байршил ─────────────

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderRadius: radius.xl, padding: padded ? 16 : 0 }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.line }, style]} />;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Txt variant="heading" style={{ fontSize: 21 }} accessibilityRole="header">
        {title}
      </Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="link" style={[styles.pill, { borderColor: c.line }]}>
          <Txt variant="small" style={{ fontWeight: "600" }}>
            {action}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: string;
  onAction?: () => void;
}) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 56, paddingHorizontal: 32 }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" }}>
        <Icon size={30} color={c.muted} strokeWidth={1.6} />
      </View>
      <Txt variant="title" style={{ marginTop: 18, textAlign: "center" }}>
        {title}
      </Txt>
      {text ? (
        <Txt tone="muted" style={{ marginTop: 6, textAlign: "center" }}>
          {text}
        </Txt>
      ) : null}
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: 22 }} /> : null}
    </View>
  );
}

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const [v] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View accessibilityElementsHidden style={[{ backgroundColor: c.surface2, borderRadius: radius.md, opacity: v }, style]} />;
}

export function Loading() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40 }}>
      <ActivityIndicator color={c.volt} />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ alignItems: "center", padding: 32, gap: 6 }}>
      <Txt variant="title">Ачаалж чадсангүй</Txt>
      <Txt tone="muted" style={{ textAlign: "center" }}>
        {message}
      </Txt>
      {onRetry ? <Button title="Дахин оролдох" variant="outline" onPress={onRetry} style={{ marginTop: 14 }} /> : null}
    </View>
  );
}

// ───────────── Жижиг элементүүд ─────────────

export function Chip({
  label,
  active,
  onPress,
  icon: Icon,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [
        {
          height: 36,
          paddingHorizontal: 14,
          borderRadius: radius.full,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          backgroundColor: active ? c.ink : c.surface,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {Icon ? <Icon size={15} color={active ? c.canvas : c.ink} /> : null}
      <Text style={{ color: active ? c.canvas : c.ink, fontSize: 13.5, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = "ink" }: { label: string; tone?: "ink" | "sale" | "volt" | "success" | "warning" | "muted" }) {
  const { c } = useTheme();
  const map = {
    ink: [c.ink, c.canvas],
    sale: [c.sale, "#fff"],
    volt: [c.volt, c.voltInk],
    success: [c.successSoft, c.success],
    warning: [c.warningSoft, c.warning],
    muted: [c.surface2, c.muted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.full, paddingHorizontal: 9, paddingVertical: 4, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 11.5, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

export function Price({
  price,
  compareAtPrice,
  from,
  size = "md",
}: {
  price: number;
  compareAtPrice?: number | null;
  from?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const { c } = useTheme();
  const fs = size === "lg" ? 28 : size === "sm" ? 14.5 : 16;
  const sale = compareAtPrice != null && compareAtPrice > price;
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 6 }}>
      <Text style={{ fontSize: fs, fontWeight: "700", color: sale ? c.sale : c.ink, letterSpacing: -0.3, fontVariant: ["tabular-nums"] }}>
        {formatMNT(price)}
        {from ? <Text style={{ fontSize: 12, color: c.muted, fontWeight: "400" }}>-аас</Text> : null}
      </Text>
      {sale ? (
        <Text style={{ fontSize: fs * 0.78, color: c.muted, textDecorationLine: "line-through", fontVariant: ["tabular-nums"] }}>
          {formatMNT(compareAtPrice)}
        </Text>
      ) : null}
    </View>
  );
}

export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 1 }} accessibilityLabel={`5-аас ${value.toFixed(1)} од`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} color="#f5a524" fill={value >= i - 0.25 ? "#f5a524" : "transparent"} strokeWidth={1.6} />
      ))}
    </View>
  );
}

export function RatingSummary({ value, count }: { value: number; count: number }) {
  if (count === 0)
    return (
      <Txt variant="caption" tone="muted">
        Сэтгэгдэлгүй
      </Txt>
    );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      <Stars value={value} size={12} />
      <Txt variant="caption" tone="muted">
        {value.toFixed(1)} ({count})
      </Txt>
    </View>
  );
}

export function QuantityStepper({ value, max, onChange, disabled }: { value: number; max: number; onChange: (n: number) => void; disabled?: boolean }) {
  const { c } = useTheme();
  const btn = (Icon: LucideIcon, next: number, label: string, off: boolean) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={off || disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", opacity: off || disabled ? 0.35 : 1 }}
    >
      <Icon size={16} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: c.surface, borderRadius: radius.full, paddingHorizontal: 2 }}>
      {btn(Minus, value - 1, "Хасах", value <= 1)}
      <Text style={{ minWidth: 26, textAlign: "center", fontSize: 15, fontWeight: "600", color: c.ink, fontVariant: ["tabular-nums"] }}>{value}</Text>
      {btn(Plus, value + 1, "Нэмэх", value >= max)}
    </View>
  );
}

export function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "success" | "sale" }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 5 }}>
      <Txt tone={tone ?? (strong ? "ink" : "muted")} variant={strong ? "title" : "body"}>
        {label}
      </Txt>
      <Txt tone={tone ?? "ink"} variant={strong ? "title" : "body"} style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Txt>
    </View>
  );
}

// ───────────── Доороос гарах цонх ─────────────

export function Sheet({
  open,
  onClose,
  title,
  children,
  scroll = true,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} onPress={onClose} accessibilityLabel="Хаах" />
        <View style={[styles.sheet, { backgroundColor: c.canvas, paddingBottom: footer ? 0 : insets.bottom + 16 }]}>
          <View style={[styles.grabber, { backgroundColor: c.line }]} />
          {title ? (
            <View style={styles.sheetHeader}>
              <Txt variant="title" style={{ flex: 1 }} accessibilityRole="header">
                {title}
              </Txt>
              <IconButton icon={X} label="Хаах" onPress={onClose} size={34} />
            </View>
          ) : null}
          {scroll ? (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : (
            <View style={{ paddingHorizontal: 20 }}>{children}</View>
          )}
          {footer ? (
            <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Жагсаалтаас нэгийг сонгох (select-ийн оронд) */
export function SelectField({
  value,
  options,
  placeholder,
  onChange,
  title,
  invalid,
}: {
  value: string;
  options: readonly string[];
  placeholder?: string;
  onChange: (v: string) => void;
  title: string;
  invalid?: boolean;
}) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${value || "сонгоогүй"}`}
        style={{
          height: 50,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: invalid ? c.sale : c.line,
          paddingHorizontal: 14,
          justifyContent: "center",
          backgroundColor: c.canvas,
        }}
      >
        <Txt tone={value ? "ink" : "muted"} style={{ fontSize: 16 }}>
          {value || placeholder || "Сонгох"}
        </Txt>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        {options.map((o) => (
          <Pressable
            key={o}
            onPress={() => {
              onChange(o);
              setOpen(false);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: o === value }}
            style={({ pressed }) => ({
              paddingVertical: 14,
              paddingHorizontal: 4,
              flexDirection: "row",
              justifyContent: "space-between",
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderColor: c.line,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Txt style={{ fontWeight: o === value ? "600" : "400" }}>{o}</Txt>
            {o === value ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.volt, alignSelf: "center" }} /> : null}
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 },
  pill: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  sheet: { borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, maxHeight: "92%" },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, marginTop: 8 },
  sheetHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
});
