import { formatMNT, type ProductCard, type SpotlightBrand } from "@volt/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, Pause, Play, Plus } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Easing, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";
import { Backdrop, pad2, useAddMany, useAddOne } from "./stage";

/**
 * IQ Brand — "тайзан дээрх эгнээ" (вэбийн LineupStage-ийн аппын хувилбар).
 *  - Голын бараа том, тод; хажуугийнх нь жижиг, бүдэг. 4.8 секунд тутам өөрөө солигдоно
 *  - Хажуу тийш чирж шилжинэ, голын бараан дээр дарахад "Хамт авах иж бүрдэл" нээгдэнэ
 *  - Дэвсгэр нь аппын өнгө (цайвар / бараан горимыг дагана)
 */

const MAX_ITEMS = 8;
const STEP_MS = 4800;

/** Тухайн бараатай хамт авах 2 бараа: өөр ангиллаас 1, ижил ангиллаас 1 (вэбтэй ижил дүрэм) */
function companionsOf(products: ProductCard[], p: ProductCard): ProductCard[] {
  const others = products.filter((x) => x.id !== p.id);
  const rank = (x: ProductCard) => (x.quickAdd ? 0 : 1);
  const diff = others.filter((x) => x.category.id !== p.category.id).sort((a, b) => rank(a) - rank(b))[0];
  const same = others.filter((x) => x.category.id === p.category.id).sort((a, b) => rank(a) - rank(b))[0];
  const picked = [diff, same].filter((x): x is ProductCard => !!x);
  for (const x of others) if (picked.length < 2 && !picked.includes(x)) picked.push(x);
  return picked;
}

/** Голоос хэдэн алхам зайтай вэ (тойрог хэлбэрээр) */
const offsetOf = (i: number, active: number, n: number) => {
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  return d;
};

export function LineupStage({ spotlight }: { spotlight: SpotlightBrand }) {
  const { c, isDark } = useTheme();
  const { brand } = spotlight;
  const products = spotlight.products.slice(0, MAX_ITEMS);
  const n = products.length;
  const [active, setActive] = useState(0);
  const [look, setLook] = useState(false);
  const [playing, setPlaying] = useState(true);

  const go = (i: number) => setActive(((i % n) + n) % n);

  if (n === 0) return null;
  const current = products[active]!;

  return (
    <View style={{ backgroundColor: c.surface, overflow: "hidden", borderColor: c.line, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth }}>
      {/* Студийн гэрэл: төвд цайвар толбо */}
      <Backdrop inner={isDark ? "#262932" : c.canvas} outer={c.surface} cy="55%" />

      <View style={{ paddingHorizontal: 20, paddingTop: 30 }}>
        <Text style={{ color: c.ink, fontSize: 38, fontWeight: "800", letterSpacing: -1.4 }} accessibilityRole="header">
          {brand.name}
        </Text>
        <Text style={{ color: c.muted, fontSize: 14.5, marginTop: 6, lineHeight: 21 }}>
          {spotlight.categories.map((x) => x.name).join(", ")} — хурлын өрөөг бүрэн тоноглох {spotlight.productCount} бараа. Бараан
          дээр дарж, хамт авах иж бүрдлийг нь харна уу.
        </Text>
        <Pressable
          onPress={() => router.push({ pathname: "/search", params: { brand: brand.slug } })}
          accessibilityRole="link"
          style={({ pressed }) => [styles.pill, { backgroundColor: c.ink, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={{ color: c.canvas, fontWeight: "600", fontSize: 14 }}>Бүх {brand.name} бараа</Text>
          <ArrowRight size={16} color={c.canvas} />
        </Pressable>
      </View>

      {look ? (
        <LookView product={current} companions={companionsOf(products, current)} onClose={() => setLook(false)} />
      ) : (
        <>
          <Lineup products={products} active={active} onGo={go} onOpen={() => setLook(true)} />
          <Progress
            products={products}
            active={active}
            playing={playing}
            onDone={() => go(active + 1)}
            onGo={go}
            onToggle={() => setPlaying((v) => !v)}
          />
        </>
      )}
    </View>
  );
}

function LineupItem({
  product,
  d,
  spacing,
  itemW,
  onPress,
}: {
  product: ProductCard;
  d: number;
  spacing: number;
  itemW: number;
  onPress: () => void;
}) {
  const { c } = useTheme();
  const [pos] = useState(() => new Animated.Value(d));
  const lastD = useRef(d);
  const a = Math.abs(d);
  const visible = a <= 1;
  const isActive = d === 0;

  // d өөрчлөгдөхөд байрлалыг зөөлөн шилжүүлнэ; тойргоор үсрэх (|Δ| > 2) үед шууд тавина
  useEffect(() => {
    if (Math.abs(d - lastD.current) > 2) pos.setValue(d);
    else Animated.timing(pos, { toValue: d, duration: 750, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true }).start();
    lastD.current = d;
  }, [d, pos]);

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={{
        position: "absolute",
        bottom: 8,
        left: "50%",
        width: itemW,
        marginLeft: -itemW / 2,
        zIndex: 10 - a,
        opacity: pos.interpolate({ inputRange: [-2, -1, 0, 1, 2], outputRange: [0, 0.45, 1, 0.45, 0], extrapolate: "clamp" }),
        transform: [
          { translateX: Animated.multiply(pos, spacing) },
          { translateY: pos.interpolate({ inputRange: [-2, -1, 0, 1, 2], outputRange: [-30, -18, 0, -18, -30], extrapolate: "clamp" }) },
          { scale: pos.interpolate({ inputRange: [-2, -1, 0, 1, 2], outputRange: [0.45, 0.66, 1, 0.66, 0.45], extrapolate: "clamp" }) },
        ],
      }}
    >
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={isActive ? `${product.name} — иж бүрдлийг харах` : product.name}>
        <Image source={assetUrl(product.image?.url)} contentFit="contain" blurRadius={isActive ? 0 : 4} style={{ width: itemW, aspectRatio: 1 }} />
        {isActive ? (
          <View style={[styles.plus, { backgroundColor: c.ink, borderColor: c.surface }]}>
            <Plus size={16} color={c.canvas} />
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

function Lineup({ products, active, onGo, onOpen }: { products: ProductCard[]; active: number; onGo: (i: number) => void; onOpen: () => void }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 640);
  const itemW = Math.min(250, w * 0.62);
  const spacing = w * 0.4;
  const n = products.length;
  const current = products[active]!;

  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => {
      if (g.dx < -40) onGo(active + 1);
      else if (g.dx > 40) onGo(active - 1);
    },
  });

  return (
    <View>
      <View {...pan.panHandlers} style={{ height: itemW + 50, marginTop: 14 }}>
        {products.map((p, i) => {
          const d = offsetOf(i, active, n);
          return <LineupItem key={p.id} product={p} d={d} spacing={spacing} itemW={itemW} onPress={() => (d === 0 ? onOpen() : onGo(i))} />;
        })}
      </View>
      <View style={{ alignItems: "center", paddingHorizontal: 20, minHeight: 50 }} accessibilityLiveRegion="polite">
        <Text style={{ color: c.ink, fontSize: 16, fontWeight: "600", textAlign: "center" }} numberOfLines={2}>
          {current.name}
        </Text>
        <Text style={{ color: c.muted, fontSize: 14.5, marginTop: 3, fontVariant: ["tabular-nums"] }}>{formatMNT(current.price)}</Text>
      </View>
    </View>
  );
}

function Progress({
  products,
  active,
  playing,
  onDone,
  onGo,
  onToggle,
}: {
  products: ProductCard[];
  active: number;
  playing: boolean;
  onDone: () => void;
  onGo: (i: number) => void;
  onToggle: () => void;
}) {
  const { c } = useTheme();
  const [fill] = useState(() => new Animated.Value(0));
  const [doneTick, setDoneTick] = useState(0);

  useEffect(() => {
    fill.setValue(playing ? 0 : 1);
    if (!playing) return;
    const anim = Animated.timing(fill, { toValue: 1, duration: STEP_MS, easing: Easing.linear, useNativeDriver: false });
    anim.start(({ finished }) => {
      if (finished) setDoneTick((t) => t + 1);
    });
    return () => anim.stop();
  }, [active, playing, fill]);

  // Дүүрмэгц дараагийн бараа руу (effect-ээс state шинэчилж, дараа нь эцэгт мэдэгдэнэ)
  useEffect(() => {
    if (doneTick > 0) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneTick]);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 26 }}>
      <View style={{ flex: 1, flexDirection: "row", gap: 5 }}>
        {products.map((p, i) => {
          const isActive = i === active;
          return (
            <Pressable
              key={p.id}
              onPress={() => onGo(i)}
              accessibilityRole="button"
              accessibilityLabel={`${pad2(i + 1)}: ${p.name}`}
              accessibilityState={{ selected: isActive }}
              hitSlop={{ top: 12, bottom: 12 }}
              style={{ flex: isActive ? 4.5 : 1 }}
            >
              <View style={{ height: 2, borderRadius: 1, backgroundColor: c.line, overflow: "hidden" }}>
                {isActive ? (
                  <Animated.View
                    style={{
                      height: 2,
                      backgroundColor: c.ink,
                      width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                    }}
                  />
                ) : i < active ? (
                  <View style={{ height: 2, backgroundColor: c.muted, opacity: 0.6 }} />
                ) : null}
              </View>
              <Text style={{ marginTop: 7, fontSize: 11.5, color: isActive ? c.ink : c.muted, fontWeight: isActive ? "600" : "400", fontVariant: ["tabular-nums"] }} numberOfLines={1}>
                {pad2(i + 1)}
                {isActive ? `  ${p.category.name}` : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={playing ? "Зогсоох" : "Үргэлжлүүлэх"} hitSlop={8} style={styles.iconBtn}>
        {playing ? <Pause size={18} color={c.ink} /> : <Play size={18} color={c.ink} />}
      </Pressable>
    </View>
  );
}

/** Иж бүрдэл: тайзан дээр 3 бараа дугаартай цэгтэй, доор нь жагсаалт */
function LookView({ product, companions, onClose }: { product: ProductCard; companions: ProductCard[]; onClose: () => void }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 640) - 40;
  const items = [product, ...companions];
  const total = items.reduce((s, p) => s + p.price, 0);
  const addable = items.filter((p) => p.quickAdd);
  const missing = items.length - addable.length;
  const [picked, setPicked] = useState<number | null>(null);
  const [anims] = useState(() => items.map(() => new Animated.Value(0)));
  const one = useAddOne();
  const many = useAddMany();

  useEffect(() => {
    Animated.stagger(
      110,
      anims.map((v) => Animated.timing(v, { toValue: 1, duration: 520, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true })),
    ).start();
  }, [anims]);

  // Тайзан дээрх байрлал: гол бараа том (зүүн), хамтрагчид баруун талд
  const spots = [
    { left: 0, bottom: 0, size: w * 0.56 },
    { left: w * 0.5, bottom: w * 0.2, size: w * 0.3 },
    { left: w * 0.7, bottom: w * 0.02, size: w * 0.3 },
  ];

  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 26 }}>
      <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.back, { borderColor: c.line, backgroundColor: c.canvas, opacity: pressed ? 0.8 : 1 }]}>
        <ArrowLeft size={16} color={c.ink} />
        <Text style={{ color: c.ink, fontSize: 14, fontWeight: "500" }}>Бүх бараа</Text>
      </Pressable>

      <View style={{ height: w * 0.62, marginTop: 8 }}>
        {items.map((p, i) => {
          const s = spots[i]!;
          const v = anims[i]!;
          return (
            <Animated.View
              key={p.id}
              style={{
                position: "absolute",
                left: s.left,
                bottom: s.bottom,
                width: s.size,
                zIndex: i === 1 ? 1 : 2,
                opacity: v,
                transform: [
                  { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [i === 0 ? 0 : 30, 0] }) },
                  { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                ],
              }}
            >
              <Image source={assetUrl(p.image?.url)} contentFit="contain" style={{ width: s.size, aspectRatio: 1 }} />
              <Pressable
                onPress={() => setPicked(i)}
                accessibilityRole="button"
                accessibilityLabel={`${i + 1}: ${p.name}`}
                hitSlop={8}
                style={[
                  styles.dot,
                  { backgroundColor: picked === i ? c.volt : c.canvas, borderColor: picked === i ? c.voltSoft : c.line },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: picked === i ? c.voltInk : c.ink }}>{i + 1}</Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 6 }}>Цэг дээр дарж бараагаа харна уу</Text>

      <View style={[styles.panel, { backgroundColor: c.canvas, borderColor: c.line }]}>
        <View style={{ padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
          <Text style={{ color: c.ink, fontSize: 18, fontWeight: "700", letterSpacing: -0.3 }}>Хамт авах иж бүрдэл</Text>
          <Text style={{ color: c.muted, fontSize: 13.5, marginTop: 3 }}>
            {product.name}-д тохирох {companions.length} бараа
          </Text>
        </View>
        {items.map((p, i) => (
          <View
            key={p.id}
            style={[
              styles.row,
              { borderColor: c.line, backgroundColor: picked === i ? c.voltSoft : "transparent" },
              i === items.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <View style={[styles.thumb, { backgroundColor: c.surface }]}>
              <Image source={assetUrl(p.image?.url)} contentFit="contain" style={{ width: 50, height: 50 }} />
              <View style={[styles.num, { backgroundColor: c.ink }]}>
                <Text style={{ color: c.canvas, fontSize: 10.5, fontWeight: "700" }}>{i + 1}</Text>
              </View>
            </View>
            <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: p.slug } })} accessibilityRole="link">
              <Text style={{ color: c.muted, fontSize: 12 }}>{p.category.name}</Text>
              <Text style={{ color: c.ink, fontSize: 14, fontWeight: "500" }} numberOfLines={2}>
                {p.name}
              </Text>
              <Text style={{ color: c.ink, fontSize: 14, marginTop: 1, fontVariant: ["tabular-nums"] }}>{formatMNT(p.price)}</Text>
            </Pressable>
            {p.quickAdd ? (
              <Pressable
                onPress={() => one.run(p)}
                disabled={one.pending}
                accessibilityRole="button"
                accessibilityLabel={`${p.name} — сагсанд нэмэх`}
                hitSlop={6}
                style={({ pressed }) => [styles.add, { borderColor: c.line, opacity: pressed ? 0.7 : 1 }]}
              >
                <Plus size={17} color={c.ink} />
              </Pressable>
            ) : (
              <Pressable
                onPress={() => one.run(p)}
                accessibilityRole="link"
                style={({ pressed }) => [styles.choose, { borderColor: c.line, opacity: pressed ? 0.7 : 1 }]}
              >
                <Text style={{ color: c.ink, fontSize: 13, fontWeight: "500" }}>Сонгох</Text>
              </Pressable>
            )}
          </View>
        ))}
        <View style={{ padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
            <Text style={{ color: c.muted, fontSize: 14 }}>Нийт {items.length} бараа</Text>
            <Text style={{ color: c.ink, fontSize: 19, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{formatMNT(total)}</Text>
          </View>
          {addable.length > 0 ? (
            <Pressable
              onPress={() => many.run(addable)}
              disabled={many.busy}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cta, { backgroundColor: c.ink, opacity: pressed || many.busy ? 0.85 : 1 }]}
            >
              {many.busy ? <ActivityIndicator color={c.canvas} /> : <Plus size={18} color={c.canvas} />}
              <Text style={{ color: c.canvas, fontSize: 16, fontWeight: "600" }}>
                {missing ? `${addable.length} барааг сагсанд нэмэх` : "Бүгдийг сагсанд нэмэх"}
              </Text>
            </Pressable>
          ) : null}
          {missing > 0 ? (
            <Text style={{ color: c.muted, fontSize: 12, textAlign: "center", marginTop: 8 }}>Сонголттой барааг «Сонгох» дээр дарж нэмнэ</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { marginTop: 16, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: 18, borderRadius: radius.full },
  plus: { position: "absolute", right: "10%", top: "20%", width: 34, height: 34, borderRadius: 17, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", marginTop: -14 },
  back: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1 },
  dot: { position: "absolute", left: "50%", top: "36%", marginLeft: -15, width: 30, height: 30, borderRadius: 15, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  panel: { marginTop: 18, borderRadius: radius.xl, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  thumb: { width: 60, height: 60, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  num: { position: "absolute", left: -5, top: -5, width: 19, height: 19, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  add: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  choose: { height: 34, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, justifyContent: "center" },
  cta: { marginTop: 14, height: 52, borderRadius: radius.full, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
});
