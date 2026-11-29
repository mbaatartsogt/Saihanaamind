import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArrowRight, Search } from "lucide-react-native";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CategoryIcon } from "@/components/CategoryIcon";
import { HeroCarousel } from "@/components/HeroCarousel";
import { Logo } from "@/components/Logo";
import { Perks } from "@/components/Perks";
import { ProductRail } from "@/components/ProductRail";
import { LineupStage } from "@/components/LineupStage";
import { ShelfWall } from "@/components/ShelfWall";
import { Spotlight } from "@/components/Spotlight";
import { ErrorState, SectionHeader, Skeleton, Txt } from "@/components/ui";
import { useHome } from "@/features/catalog";
import { getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { openLink } from "@/lib/links";
import { radius, useTheme } from "@/lib/theme";

export default function HomeScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data, isPending, isError, error, refetch } = useHome();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), qc.invalidateQueries({ queryKey: ["cart"] })]);
    setRefreshing(false);
  };

  const search = (params: Record<string, string>) => router.push({ pathname: "/search", params });

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      {/* Дээд мөр: лого + хайлт */}
      <View style={[styles.top, { paddingTop: insets.top + 8, backgroundColor: c.canvas, borderColor: c.line }]}>
        <Logo />
        <Pressable
          onPress={() => router.push({ pathname: "/search", params: { focus: "1" } })}
          accessibilityRole="search"
          accessibilityLabel="Бараа, брэнд хайх"
          style={({ pressed }) => [styles.searchBox, { backgroundColor: c.surface, opacity: pressed ? 0.8 : 1 }]}
        >
          <Search size={18} color={c.muted} />
          <Text style={{ color: c.muted, fontSize: 15 }}>Бараа, брэнд хайх</Text>
        </Pressable>
      </View>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.volt} />} contentContainerStyle={{ paddingBottom: 32 }}>
        {isError ? <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} /> : null}

        <HeroCarousel banners={data?.heroBanners} loading={isPending} />

        {/* Anker — тавиурт хана, IQ Brand — тайзан дээрх эгнээ (вэбтэй ижил); бусад брэнд энгийн хэсэг */}
        {data?.spotlights.map((sp, i) =>
          sp.brand.slug === "anker" ? (
            <ShelfWall key={sp.brand.id} spotlight={sp} />
          ) : sp.brand.slug === "iqmeet" ? (
            <LineupStage key={sp.brand.id} spotlight={sp} />
          ) : (
            <Spotlight key={sp.brand.id} spotlight={sp} tone={i % 2 === 0 ? "dark" : "light"} />
          ),
        )}

        {/* Ангилал */}
        <View style={{ paddingTop: 28 }}>
          <SectionHeader title="Ангиллаар үзэх" action="Бүгд" onAction={() => router.navigate("/categories")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {(isPending ? Array.from({ length: 5 }, () => null) : (data?.categories ?? [])).map((cat, i) =>
              cat ? (
                <Pressable
                  key={cat.id}
                  onPress={() => search({ category: cat.slug })}
                  accessibilityRole="link"
                  accessibilityLabel={cat.name}
                  style={({ pressed }) => [styles.catTile, { backgroundColor: c.surface, opacity: pressed ? 0.8 : 1 }]}
                >
                  <View style={[styles.catIcon, { backgroundColor: c.canvas }]}>
                    <CategoryIcon name={cat.icon} color={c.ink} size={24} />
                  </View>
                  <Txt variant="small" style={{ fontWeight: "500", textAlign: "center" }} numberOfLines={2}>
                    {cat.name}
                  </Txt>
                </Pressable>
              ) : (
                <Skeleton key={i} style={{ width: 96, height: 112, borderRadius: radius.xl }} />
              ),
            )}
          </ScrollView>
        </View>

        <ProductRail title="Онцлох бараа" products={data?.featured} loading={isPending} onViewAll={() => search({ sort: "popular" })} />
        <ProductRail title="Хямдралтай" products={data?.onSale} loading={isPending} onViewAll={() => search({ onSale: "true", sort: "discount" })} />

        {/* Урамшууллын banner */}
        {data && data.promoBanners.length > 0 ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 28, gap: 12 }}>
            {data.promoBanners.map((b) => {
              const light = b.theme === "light";
              return (
                <Pressable
                  key={b.id}
                  onPress={() => openLink(b.linkUrl)}
                  accessibilityRole="link"
                  accessibilityLabel={b.title}
                  style={{ borderRadius: radius.xl, overflow: "hidden", height: Math.round((width - 40) * 0.46) }}
                >
                  <Image source={assetUrl(b.mobileImageUrl ?? b.imageUrl)} contentFit="cover" contentPosition="right" style={StyleSheet.absoluteFill} />
                  <View style={{ padding: 18, maxWidth: "60%", flex: 1, justifyContent: "center" }}>
                    <Text style={{ color: light ? "#fff" : "#15171c", fontSize: 19, fontWeight: "700", letterSpacing: -0.4 }} numberOfLines={2}>
                      {b.title}
                    </Text>
                    {b.subtitle ? (
                      <Text style={{ color: light ? "rgba(255,255,255,0.75)" : "rgba(21,23,28,0.7)", fontSize: 13, marginTop: 4 }} numberOfLines={2}>
                        {b.subtitle}
                      </Text>
                    ) : null}
                    <View style={[styles.promoCta, { backgroundColor: light ? "#fff" : "#15171c" }]}>
                      <Text style={{ color: light ? "#15171c" : "#fff", fontSize: 13, fontWeight: "600" }}>{b.buttonText ?? "Үзэх"}</Text>
                      <ArrowRight size={14} color={light ? "#15171c" : "#fff"} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <ProductRail title="Шинээр ирсэн" products={data?.newArrivals} loading={isPending} onViewAll={() => search({ sort: "newest" })} />
        <ProductRail title="Их борлуулалттай" products={data?.bestSellers} loading={isPending} onViewAll={() => search({ sort: "popular" })} />

        {/* Брэндүүд */}
        {data && data.brands.length > 0 ? (
          <View style={{ paddingTop: 28 }}>
            <SectionHeader title="Брэндүүд" />
            <View style={styles.brandGrid}>
              {data.brands.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => search({ brand: b.slug })}
                  accessibilityRole="link"
                  accessibilityLabel={`${b.name}, ${b.productCount} бараа`}
                  style={({ pressed }) => [styles.brand, { backgroundColor: c.surface, width: (width - 40 - 20) / 3, opacity: pressed ? 0.8 : 1 }]}
                >
                  <Text style={{ color: c.ink, fontSize: 15.5, fontWeight: "700", letterSpacing: -0.4 }} numberOfLines={1}>
                    {b.name}
                  </Text>
                  <Txt variant="caption" tone="muted">
                    {b.productCount} бараа
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <Perks />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20, paddingBottom: 12, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  searchBox: { height: 44, borderRadius: radius.full, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  catTile: { width: 96, paddingTop: 14, paddingBottom: 12, paddingHorizontal: 6, borderRadius: radius.xl, alignItems: "center", gap: 9 },
  catIcon: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  promoCta: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", marginTop: 12, height: 32, paddingHorizontal: 14, borderRadius: radius.full },
  brandGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 20 },
  brand: { height: 68, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: 6 },
});
