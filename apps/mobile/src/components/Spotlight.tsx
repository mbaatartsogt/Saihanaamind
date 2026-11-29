import type { SpotlightBrand } from "@volt/shared";
import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { radius, ThemeScope, useTheme } from "@/lib/theme";
import { ProductCard } from "./ProductCard";

/** Онцлох брэнд (Anker, IQMeet) — вэбийн SpotlightSection: бараан / цайвар ээлжилнэ */
export function Spotlight({ spotlight, tone }: { spotlight: SpotlightBrand; tone: "dark" | "light" }) {
  return (
    <ThemeScope scheme={tone}>
      <SpotlightInner spotlight={spotlight} />
    </ThemeScope>
  );
}

function SpotlightInner({ spotlight }: { spotlight: SpotlightBrand }) {
  const { c, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(184, Math.round((width - 20 - 12) / 2.35));
  const brand = spotlight.brand;
  const top = spotlight.categories.slice(0, 3).map((x) => x.name);
  const goBrand = (category?: string) => router.push({ pathname: "/search", params: { brand: brand.slug, ...(category ? { category } : {}) } });

  return (
    <View style={{ backgroundColor: isDark ? c.canvas : c.surface, paddingTop: 30, paddingBottom: 28 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={{ color: c.ink, fontSize: 34, fontWeight: "800", letterSpacing: -1.2 }} accessibilityRole="header">
          {brand.name}
        </Text>
        <Text style={{ color: c.muted, fontSize: 14.5, marginTop: 6, lineHeight: 20 }}>
          {top.join(", ")} — албан ёсны баталгаатай {spotlight.productCount} бараа.
        </Text>
        <Pressable
          onPress={() => goBrand()}
          accessibilityRole="link"
          style={({ pressed }) => ({
            marginTop: 16,
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            height: 40,
            paddingHorizontal: 18,
            borderRadius: radius.full,
            backgroundColor: c.ink,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ color: c.canvas, fontWeight: "600", fontSize: 14 }}>Бүх {brand.name} бараа</Text>
          <ArrowRight size={16} color={c.canvas} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, marginTop: 18 }}>
        {spotlight.categories.map((x) => (
          <Pressable
            key={x.id}
            onPress={() => goBrand(x.slug)}
            style={({ pressed }) => ({
              flexDirection: "row",
              gap: 6,
              alignItems: "center",
              height: 34,
              paddingHorizontal: 14,
              borderRadius: radius.full,
              backgroundColor: isDark ? c.surface2 : c.canvas,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={{ color: c.ink, fontSize: 13, fontWeight: "500" }}>{x.name}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>{x.productCount}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        horizontal
        data={spotlight.products}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: isDark ? c.surface : c.canvas, borderRadius: radius.xl, padding: 8 }}>
            <ProductCard product={item} width={cardWidth} />
          </View>
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12, marginTop: 18 }}
      />
    </View>
  );
}
