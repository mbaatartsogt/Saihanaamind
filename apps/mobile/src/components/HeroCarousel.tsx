import type { BannerDto } from "@volt/shared";
import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Defs, Line, RadialGradient, Rect, Stop } from "react-native-svg";
import { assetUrl } from "@/lib/config";
import { openLink } from "@/lib/links";
import { radius } from "@/lib/theme";
import { Skeleton } from "./ui";

const DEFAULT_ACCENT = "#5b8cff";
const COUNTDOWN_MAX_DAYS = 30;
const AUTOPLAY_MS = 6000;

/** "Anker хямдрал — [[20%]] хүртэл" → [[...]] хэсгийг accent өнгөөр */
function Headline({ text, accent, color }: { text: string; accent: string; color: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\])/g).filter(Boolean);
  return (
    <Text style={[styles.title, { color }]} numberOfLines={3}>
      {parts.map((p, i) =>
        p.startsWith("[[") ? (
          <Text key={i} style={{ color: accent }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

export const plainTitle = (text: string) => text.replace(/\[\[([^\]]+)\]\]/g, "$1");

function dateRange(start: string | null, end: string | null) {
  if (!end) return null;
  const f = (iso: string) => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")}`;
  };
  return start ? `${f(start)} – ${f(end)}` : `${f(end)} хүртэл`;
}

function Countdown({ endsAt }: { endsAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  const end = endsAt ? new Date(endsAt).getTime() : 0;
  const active = !!endsAt && end > now && end - now < COUNTDOWN_MAX_DAYS * 86_400_000;
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  if (!active) return null;
  const s = Math.max(0, Math.floor((end - now) / 1000));
  const cells = [
    [Math.floor(s / 86400), "Өдөр"],
    [Math.floor((s % 86400) / 3600), "Цаг"],
    [Math.floor((s % 3600) / 60), "Мин"],
    [s % 60, "Сек"],
  ] as const;
  return (
    <View style={styles.countdown} accessibilityLabel={`Дуусахад ${cells[0][0]} өдөр ${cells[1][0]} цаг үлдлээ`}>
      {cells.map(([v, l]) => (
        <View key={l} style={styles.cell}>
          <Text style={styles.cellNum}>{String(v).padStart(2, "0")}</Text>
          <Text style={styles.cellLabel}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

/** Гэрэлтэй тайз — вэбийн StageBackdrop-ийн хялбаршуулсан хувилбар (SVG) */
function StageBackdrop({ accent, w, h }: { accent: string; w: number; h: number }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="88%" rx="75%" ry="60%">
          <Stop offset="0" stopColor={accent} stopOpacity={0.75} />
          <Stop offset="0.45" stopColor={accent} stopOpacity={0.18} />
          <Stop offset="1" stopColor={accent} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="core" cx="50%" cy="84%" rx="32%" ry="22%">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={w} height={h} fill="#05060a" />
      <Rect width={w} height={h} fill="url(#glow)" />
      <Rect width={w} height={h} fill="url(#core)" />
      <Line x1={-w * 0.1} y1={h * 0.93} x2={w * 0.42} y2={h * 0.89} stroke={accent} strokeOpacity={0.6} strokeWidth={1} />
      <Line x1={w * 0.6} y1={h * 0.9} x2={w * 1.1} y2={h * 0.95} stroke={accent} strokeOpacity={0.5} strokeWidth={1} />
    </Svg>
  );
}

function Slide({ b, w, h }: { b: BannerDto; w: number; h: number }) {
  const accent = b.accent ?? DEFAULT_ACCENT;
  const range = dateRange(b.startsAt, b.endsAt);
  const stage = b.layout === "stage";
  const lightText = stage || b.theme === "light";
  const fg = lightText ? "#ffffff" : "#15171c";

  return (
    <Pressable
      onPress={() => openLink(b.linkUrl)}
      accessibilityRole="link"
      accessibilityLabel={plainTitle(b.title)}
      style={{ width: w, height: h, overflow: "hidden", backgroundColor: "#05060a" }}
    >
      {stage ? (
        <>
          <StageBackdrop accent={accent} w={w} h={h} />
          <Image
            source={assetUrl(b.mobileImageUrl ?? b.imageUrl)}
            contentFit="contain"
            style={{ position: "absolute", left: w * 0.1, right: w * 0.1, bottom: h * 0.07, height: h * 0.34 }}
          />
        </>
      ) : (
        <>
          <Image source={assetUrl(b.mobileImageUrl ?? b.imageUrl)} contentFit="cover" style={StyleSheet.absoluteFill} />
          {lightText ? <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.25)" }]} /> : null}
        </>
      )}
      <View style={styles.copy}>
        {range ? <Text style={[styles.range, { color: lightText ? "rgba(255,255,255,0.75)" : "rgba(21,23,28,0.7)" }]}>{range}</Text> : null}
        <Headline text={b.title} accent={accent} color={fg} />
        {b.subtitle ? (
          <Text style={[styles.subtitle, { color: lightText ? "rgba(255,255,255,0.78)" : "rgba(21,23,28,0.75)" }]} numberOfLines={2}>
            {b.subtitle}
          </Text>
        ) : null}
        <Countdown endsAt={b.endsAt} />
        {b.linkUrl ? (
          <View style={[styles.cta, { backgroundColor: lightText ? "#fff" : "#15171c" }]}>
            <Text style={{ color: lightText ? "#15171c" : "#fff", fontWeight: "600", fontSize: 14 }}>{b.buttonText ?? "Дэлгэрэнгүй"}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function HeroCarousel({ banners, loading }: { banners?: BannerDto[]; loading?: boolean }) {
  const { width } = useWindowDimensions();
  const h = Math.round(Math.min(640, width * 1.52));
  const list = useRef<FlatList<BannerDto>>(null);
  const [index, setIndex] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const count = banners?.length ?? 0;

  // Автоматаар гүйлгэх (хэрэглэгч гараар гүйлгэж байх үед зогсоно)
  useEffect(() => {
    if (count < 2 || interacting) return;
    const t = setTimeout(() => {
      const next = (index + 1) % count;
      list.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
    }, AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [index, count, interacting]);

  // FlatList-д тогтмол функц шаардлагатай
  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setIndex(first.index);
  });

  if (loading || !banners) return <Skeleton style={{ height: h, borderRadius: 0 }} />;
  if (count === 0) return null;

  return (
    <View>
      <FlatList
        ref={list}
        data={banners}
        horizontal
        pagingEnabled
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => <Slide b={item} w={width} h={h} />}
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScrollBeginDrag={() => setInteracting(true)}
        onScrollEndDrag={() => setInteracting(false)}
      />
      {count > 1 ? (
        <View style={styles.dots} accessibilityLabel={`${index + 1} / ${count}`}>
          {banners.map((b, i) => (
            <View key={b.id} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { paddingHorizontal: 24, paddingTop: 34, alignItems: "center" },
  range: { fontSize: 13, fontWeight: "600", marginBottom: 8, fontVariant: ["tabular-nums"] },
  title: { fontSize: 31, fontWeight: "800", letterSpacing: -1, textAlign: "center", lineHeight: 36 },
  subtitle: { fontSize: 14.5, textAlign: "center", marginTop: 8, lineHeight: 20 },
  countdown: { flexDirection: "row", gap: 6, marginTop: 16 },
  cell: { width: 48, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: "#fff", alignItems: "center" },
  cellNum: { fontSize: 19, fontWeight: "700", color: "#15171c", fontVariant: ["tabular-nums"] },
  cellLabel: { fontSize: 10, color: "#5d6270" },
  cta: { marginTop: 16, height: 40, paddingHorizontal: 20, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  dots: { position: "absolute", bottom: 14, alignSelf: "center", flexDirection: "row", gap: 6, backgroundColor: "rgba(0,0,0,0.35)", paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.full },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" },
  dotActive: { width: 18, backgroundColor: "#fff" },
});
