import { formatMNT, type ProductCard, type SpotlightBrand } from "@volt/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Animated, ImageBackground, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { assetUrl } from "@/lib/config";
import { radius } from "@/lib/theme";
import { Glow, pad2, useAddOne, Vignette } from "./stage";
import { Stars } from "./ui";

/**
 * Anker — "тавиурт хана" (вэбийн ShelfWall-ийн аппын хувилбар).
 *  - Бараанууд шилэн тавиур дээр 2 баганаар жагсана, дарахад тавиурын доор улбар шар гэрэл асна
 *  - Сонгоход тухайн бараа томорч, нэр, үнэ, "Сагсанд нэмэх" гарна; хажуу тийш чирж эсвэл сумаар шилжинэ
 */

const SHELF_COUNT = 10;
const WALL = "#48464a";
const CONCRETE = require("../../assets/textures/concrete.jpg");
const LED = "#4cb8ff";
const WHITE_55 = "rgba(255,255,255,0.6)";

/** Тавиур: шилний дээд гадаргуу + ногоовтор урд ирмэг, хромон бэхэлгээ, асахад цэнхэр LED гэрэл */
function Shelf({ lit, big }: { lit: boolean; big?: boolean }) {
  return (
    <View>
      {lit ? <Glow color={LED} opacity={0.45} style={[styles.glowUp, big ? { height: 110, bottom: -10 } : { height: 64, bottom: -6 }]} /> : null}
      {/* Дээд гадаргуу */}
      <View style={[styles.glassTop, big && { height: 9 }, lit && { backgroundColor: "rgba(170,225,255,0.38)" }]} />
      {/* Урд ирмэг */}
      <View
        style={[
          styles.glassEdge,
          big && { height: 7 },
          lit && { backgroundColor: "rgba(110,205,255,0.85)", borderTopColor: "#dff6ff" },
        ]}
      />
      {lit ? <Glow color={LED} opacity={0.5} style={[styles.glowDown, big && { height: 48 }]} /> : null}
      <View style={styles.shelfShadow} />
    </View>
  );
}

function WallItem({ product, index, width, onOpen }: { product: ProductCard; index: number; width: number; onOpen: (i: number) => void }) {
  const [lit, setLit] = useState(false);
  return (
    <Pressable
      onPress={() => onOpen(index)}
      onPressIn={() => setLit(true)}
      onPressOut={() => setLit(false)}
      onHoverIn={() => setLit(true)}
      onHoverOut={() => setLit(false)}
      accessibilityRole="button"
      accessibilityLabel={`${product.name} — дэлгэрэнгүй`}
      style={{ width, paddingHorizontal: 6 }}
    >
      <Image
        source={assetUrl(product.image?.url)}
        contentFit="contain"
        style={{ width: "104%", aspectRatio: 1, alignSelf: "center", marginBottom: -width * 0.13, zIndex: 1 }}
      />
      <Shelf lit={lit} />
    </Pressable>
  );
}

export function ShelfWall({ spotlight }: { spotlight: SpotlightBrand }) {
  const { brand } = spotlight;
  const products = spotlight.products.slice(0, SHELF_COUNT);
  const { width } = useWindowDimensions();
  const [active, setActive] = useState<number | null>(null);
  const colW = Math.floor((Math.min(width, 640) - 28) / 2);

  if (products.length < 4) return null;
  const goBrand = () => router.push({ pathname: "/search", params: { brand: brand.slug } });

  return (
    <ImageBackground source={CONCRETE} resizeMode="repeat" style={{ backgroundColor: WALL, overflow: "hidden" }}>
      {/* Микроцемент хана: дээрээс тусах гэрэл, ирмэгээр бараандана */}
      <Glow color="#fff6ec" opacity={0.12} style={styles.topLight} />
      <Vignette />
      <View style={{ paddingHorizontal: 20, paddingTop: 30 }}>
        <Text style={styles.brand} accessibilityRole="header">
          {brand.name}
        </Text>
        <Text style={{ color: WHITE_55, fontSize: 14, marginTop: 6, lineHeight: 20 }}>
          {spotlight.categories
            .slice(0, 3)
            .map((x) => x.name)
            .join(", ")}{" "}
          — албан ёсны баталгаатай {spotlight.productCount} бараа
        </Text>
        <Pressable onPress={goBrand} accessibilityRole="link" style={({ pressed }) => [styles.allBtn, { opacity: pressed ? 0.85 : 1 }]}>
          <Text style={{ color: "#15171c", fontWeight: "600", fontSize: 14 }}>Бүх {brand.name} бараа</Text>
          <ArrowRight size={16} color="#15171c" />
        </Pressable>
      </View>

      {active === null ? (
        <View style={{ paddingTop: 22, paddingBottom: 26 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 8, rowGap: 26, alignSelf: "center", width: colW * 2 + 16 }}>
            {products.map((p, i) => (
              <WallItem key={p.id} product={p} index={i} width={colW} onOpen={setActive} />
            ))}
          </View>
        </View>
      ) : (
        <Focused products={products} index={active} onGo={(i) => setActive(((i % products.length) + products.length) % products.length)} onClose={() => setActive(null)} />
      )}
    </ImageBackground>
  );
}

function Focused({ products, index, onGo, onClose }: { products: ProductCard[]; index: number; onGo: (i: number) => void; onClose: () => void }) {
  const p = products[index]!;
  const { width } = useWindowDimensions();
  const { run, pending } = useAddOne();
  const [anim] = useState(() => new Animated.Value(0));
  const [dir, setDir] = useState(1);
  const stageW = Math.min(width, 640);

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 420, useNativeDriver: true }).start();
  }, [anim, index]);

  const go = (d: number) => {
    setDir(d);
    onGo(index + d);
  };

  // Хажуу тийш чирж шилжих (render бүрт шинэчилнэ — index-ийг шууд ашиглана)
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => {
      if (g.dx < -40) go(1);
      else if (g.dx > 40) go(-1);
    },
  });

  const prev = products[(index - 1 + products.length) % products.length]!;
  const next = products[(index + 1) % products.length]!;
  const imgW = Math.min(stageW * 0.7, 340);

  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 26 }}>
      <Text style={{ color: WHITE_55, fontSize: 13, fontVariant: ["tabular-nums"] }}>
        {pad2(index + 1)} / {pad2(products.length)}
      </Text>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "700", letterSpacing: -0.6, marginTop: 4, lineHeight: 29 }} numberOfLines={3}>
        {p.name}
      </Text>

      {/* Тайз: том зураг, гэрэлтэй тавиур, хажуугийн бараа бүдэг */}
      <View {...pan.panHandlers} style={{ height: imgW + 40, marginTop: 10, justifyContent: "flex-end" }}>
        <Image source={assetUrl(prev.image?.url)} contentFit="contain" style={[styles.side, { left: -28 }]} />
        <Image source={assetUrl(next.image?.url)} contentFit="contain" style={[styles.side, { right: -28 }]} />
        <Animated.View
          style={{
            alignSelf: "center",
            width: imgW + 40,
            opacity: anim,
            transform: [
              { translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [dir * 30, 0] }) },
              { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
            ],
          }}
        >
          <Image
            source={assetUrl(p.image?.url)}
            contentFit="contain"
            accessibilityLabel={p.name}
            style={{ width: imgW, aspectRatio: 1, alignSelf: "center", marginBottom: -imgW * 0.08, zIndex: 1 }}
          />
          <Shelf lit big />
        </Animated.View>
      </View>

      <View style={{ marginTop: 22, gap: 14 }}>
        {p.colors.length > 0 ? (
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Text style={styles.label}>Өнгө</Text>
            {p.colors.map((col) => (
              <View key={col.name} accessibilityLabel={col.name} style={[styles.swatch, { backgroundColor: col.hex ?? "#888" }]} />
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatMNT(p.price)}</Text>
          {p.reviewCount > 0 ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Stars value={p.avgRating} />
              <Text style={{ color: WHITE_55, fontSize: 13 }}>
                {p.avgRating.toFixed(1)} ({p.reviewCount})
              </Text>
            </View>
          ) : null}
        </View>
        {p.quickAdd ? (
          <Pressable onPress={() => run(p)} disabled={pending} accessibilityRole="button" style={({ pressed }) => [styles.cta, { backgroundColor: "#fff", opacity: pressed || pending ? 0.85 : 1 }]}>
            {pending ? <ActivityIndicator color="#15171c" /> : <Plus size={18} color="#15171c" />}
            <Text style={{ color: "#15171c", fontSize: 16, fontWeight: "600" }}>Сагсанд нэмэх</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: p.slug } })}
          accessibilityRole="link"
          style={({ pressed }) => [styles.cta, { borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", opacity: pressed ? 0.8 : 1 }]}
        >
          <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>Дэлгэрэнгүй</Text>
          <ArrowRight size={18} color="#fff" />
        </Pressable>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 22 }}>
        <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.ghost, { opacity: pressed ? 0.7 : 1 }]}>
          <ArrowLeft size={16} color="#fff" />
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }}>Бүх бараа</Text>
        </Pressable>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable onPress={() => go(-1)} accessibilityLabel="Өмнөх бараа" style={({ pressed }) => [styles.round, { opacity: pressed ? 0.7 : 1 }]}>
            <ChevronLeft size={20} color="#fff" />
          </Pressable>
          <Pressable onPress={() => go(1)} accessibilityLabel="Дараагийн бараа" style={({ pressed }) => [styles.round, { opacity: pressed ? 0.7 : 1 }]}>
            <ChevronRight size={20} color="#fff" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { color: "#fff", fontSize: 38, fontWeight: "800", letterSpacing: -1.4 },
  allBtn: {
    marginTop: 16,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    backgroundColor: "#fff",
  },
  topLight: { position: "absolute", left: "-20%", right: "-20%", top: -160, height: 520 },
  glowUp: { position: "absolute", left: "-8%", right: "-8%" },
  glowDown: { position: "absolute", left: "4%", right: "4%", top: 4, height: 40 },
  glassTop: {
    height: 6,
    marginHorizontal: 2,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    backgroundColor: "rgba(255,255,255,0.13)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.35)",
  },
  glassEdge: {
    height: 5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    backgroundColor: "rgba(140,185,176,0.5)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.6)",
  },
  shelfShadow: { position: "absolute", left: "5%", right: "5%", top: "100%", marginTop: 8, height: 4, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.13)" },
  side: { position: "absolute", bottom: 20, width: 96, height: 96, opacity: 0.35 },
  label: { color: WHITE_55, fontSize: 13, marginRight: 4 },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  cta: { height: 52, borderRadius: radius.full, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  ghost: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  round: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", alignItems: "center", justifyContent: "center" },
});
