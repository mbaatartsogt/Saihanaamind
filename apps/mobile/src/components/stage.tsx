import { MAX_QTY_PER_ITEM, type ProductCard } from "@volt/shared";
import { router } from "expo-router";
import { useId, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from "react-native-svg";
import { useCartActions } from "@/features/cart";
import { getErrorMessage } from "@/lib/api";
import { toast } from "./Toast";

/**
 * Брэндийн тусгай хэсгүүдэд (Anker тавиурт хана, IQ Brand тайз) хэрэглэх туслахууд.
 */

/** Зууван хэлбэртэй зөөлөн гэрэл (radial gradient) */
export function Glow({
  color,
  opacity = 1,
  style,
}: {
  color: string;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <View pointerEvents="none" style={style}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="0.45" stopColor={color} stopOpacity={opacity * 0.55} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx="50" cy="50" rx="50" ry="50" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Хэсгийн бүтэн дэвсгэр: дээрээс тусах гэрэл (төвөөс ирмэг рүү бараандана) */
export function Backdrop({ inner, outer, cy = "35%" }: { inner: string; outer: string; cy?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx="50%" cy={cy} rx="75%" ry="60%">
            <Stop offset="0" stopColor={inner} />
            <Stop offset="1" stopColor={outer} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Нэг барааг сагсанд нэмэх (quickAdd байхгүй бол барааны хуудас руу) */
export function useAddOne() {
  const { add } = useCartActions();
  const run = (p: ProductCard) => {
    const q = p.quickAdd;
    if (!q) {
      router.push({ pathname: "/product/[slug]", params: { slug: p.slug } });
      return;
    }
    add.mutate(
      { variantId: q.variantId, quantity: 1, maxQuantity: Math.min(q.stock, MAX_QTY_PER_ITEM) },
      {
        onSuccess: () =>
          toast.success("Сагсанд нэмэгдлээ", { description: p.name, action: { label: "Сагс", onPress: () => router.navigate("/cart") } }),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };
  return { run, pending: add.isPending };
}

/** Иж бүрдлийн бүх (шууд нэмэх боломжтой) барааг дараалан сагсанд нэмнэ */
export function useAddMany() {
  const { add } = useCartActions();
  const [busy, setBusy] = useState(false);
  const run = async (items: ProductCard[]) => {
    setBusy(true);
    let ok = 0;
    for (const p of items) {
      const q = p.quickAdd;
      if (!q) continue;
      try {
        await add.mutateAsync({ variantId: q.variantId, quantity: 1, maxQuantity: Math.min(q.stock, MAX_QTY_PER_ITEM) });
        ok++;
      } catch (err) {
        toast.error(getErrorMessage(err), { description: p.name });
      }
    }
    setBusy(false);
    if (ok > 0) toast.success(`${ok} бараа сагсанд нэмэгдлээ`, { action: { label: "Сагс", onPress: () => router.navigate("/cart") } });
  };
  return { run, busy };
}

/** Ирмэг рүү бараандах сүүдэр (төв нь тунгалаг) */
export function Vignette({ color = "#0a0a0c", opacity = 0.55, cy = "40%" }: { color?: string; opacity?: number; cy?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx="50%" cy={cy} rx="80%" ry="75%">
            <Stop offset="0.45" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} stopOpacity={opacity} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export const pad2 = (n: number) => String(n).padStart(2, "0");
