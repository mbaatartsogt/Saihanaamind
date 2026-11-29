import { CheckCircle2, Info, XCircle } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, useTheme } from "@/lib/theme";

type Kind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: Kind;
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
}
type Options = Pick<ToastItem, "description" | "action">;

let seq = 0;
const listeners = new Set<(t: ToastItem) => void>();
const emit = (kind: Kind, title: string, opts?: Options) => {
  const item = { id: ++seq, kind, title, ...opts };
  listeners.forEach((l) => l(item));
};

/** Аппын хаанаас ч дуудах мэдэгдэл (sonner-тэй ижил хэрэглээ) */
export const toast = {
  success: (title: string, opts?: Options) => emit("success", title, opts),
  error: (title: string, opts?: Options) => emit("error", title, opts),
  info: (title: string, opts?: Options) => emit("info", title, opts),
};

function ToastView({ item, onDone }: { item: ToastItem; onDone: () => void }) {
  const { c } = useTheme();
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    const t = setTimeout(
      () => Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(onDone),
      item.action ? 5000 : 3200,
    );
    return () => clearTimeout(t);
  }, [anim, item.action, onDone]);

  const Icon = item.kind === "success" ? CheckCircle2 : item.kind === "error" ? XCircle : Info;
  const tone = item.kind === "success" ? c.success : item.kind === "error" ? c.sale : c.volt;

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        { backgroundColor: c.night, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] },
      ]}
    >
      <Icon size={20} color={tone === c.volt ? "#8fa5ff" : tone} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{item.title}</Text>
        {item.description ? (
          <Text style={styles.desc} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
      </View>
      {item.action ? (
        <Pressable
          onPress={() => {
            item.action!.onPress();
            onDone();
          }}
          hitSlop={8}
          style={styles.action}
        >
          <Text style={styles.actionText}>{item.action.label}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

export function Toaster() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const l = (t: ToastItem) => setItems((prev) => [...prev.slice(-2), t]);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 8, alignItems: "center" }]}>
      {items.map((t) => (
        <ToastView key={t.id} item={t} onDone={() => setItems((prev) => prev.filter((x) => x.id !== t.id))} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    width: "92%",
    maxWidth: 440,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: radius.lg,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  title: { color: "#fff", fontSize: 14.5, fontWeight: "600" },
  desc: { color: "rgba(255,255,255,0.65)", fontSize: 13, marginTop: 2 },
  action: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, backgroundColor: "rgba(255,255,255,0.12)" },
  actionText: { color: "#fff", fontSize: 13, fontWeight: "600" },
});
