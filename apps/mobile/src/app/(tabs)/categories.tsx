import type { CategoryNode } from "@volt/shared";
import { router } from "expo-router";
import { ChevronRight, Search } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ErrorState, Skeleton, Txt } from "@/components/ui";
import { useCategories } from "@/features/catalog";
import { getErrorMessage } from "@/lib/api";
import { radius, useTheme } from "@/lib/theme";

/** Ангилал: зүүн талд үндсэн ангилал, баруун талд дэд ангиллууд (утасны дэлгүүрүүдийн түгээмэл хэлбэр) */
export default function CategoriesScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, error, refetch } = useCategories();
  const [activeId, setActiveId] = useState<string | null>(null);
  const active: CategoryNode | undefined = data?.find((x) => x.id === activeId) ?? data?.[0];
  const open = (slug: string) => router.push({ pathname: "/search", params: { category: slug } });

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Txt variant="display" accessibilityRole="header">
          Ангилал
        </Txt>
        <Pressable
          onPress={() => router.push({ pathname: "/search", params: { focus: "1" } })}
          accessibilityRole="search"
          accessibilityLabel="Хайх"
          style={[styles.searchBtn, { backgroundColor: c.surface }]}
        >
          <Search size={20} color={c.ink} />
        </Pressable>
      </View>

      {isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <View style={{ flex: 1, flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
          {/* Үндсэн ангилал */}
          <ScrollView style={{ width: 108, flexGrow: 0, backgroundColor: c.surface }} accessibilityRole="tablist">
            {isPending
              ? Array.from({ length: 7 }, (_, i) => <Skeleton key={i} style={{ height: 74, margin: 8 }} />)
              : data?.map((cat) => {
                  const on = cat.id === active?.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setActiveId(cat.id)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: on }}
                      style={[styles.side, on && { backgroundColor: c.canvas }]}
                    >
                      {on ? <View style={[styles.sideBar, { backgroundColor: c.volt }]} /> : null}
                      <CategoryIcon name={cat.icon} size={22} color={on ? c.volt : c.muted} />
                      <Text style={{ color: on ? c.ink : c.muted, fontSize: 12, fontWeight: on ? "600" : "500", textAlign: "center" }} numberOfLines={2}>
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
          </ScrollView>

          {/* Дэд ангилал */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
            {active ? (
              <>
                <Pressable
                  onPress={() => open(active.slug)}
                  accessibilityRole="link"
                  style={({ pressed }) => [styles.allRow, { backgroundColor: c.voltSoft, opacity: pressed ? 0.85 : 1 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Txt variant="title">Бүх {active.name}</Txt>
                    <Txt variant="small" tone="muted">
                      {active.productCount} бараа
                    </Txt>
                  </View>
                  <ChevronRight size={20} color={c.ink} />
                </Pressable>

                {active.children.length > 0 ? (
                  <View style={styles.grid}>
                    {active.children.map((ch) => (
                      <Pressable
                        key={ch.id}
                        onPress={() => open(ch.slug)}
                        accessibilityRole="link"
                        accessibilityLabel={`${ch.name}, ${ch.productCount} бараа`}
                        style={({ pressed }) => [styles.child, { backgroundColor: c.surface, opacity: pressed ? 0.8 : 1 }]}
                      >
                        <View style={[styles.childIcon, { backgroundColor: c.canvas }]}>
                          <CategoryIcon name={ch.icon ?? active.icon} size={22} color={c.ink} />
                        </View>
                        <Txt variant="small" style={{ fontWeight: "500", textAlign: "center" }} numberOfLines={2}>
                          {ch.name}
                        </Txt>
                        <Txt variant="caption" tone="muted">
                          {ch.productCount}
                        </Txt>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {active.description ? (
                  <Txt tone="muted" variant="small" style={{ marginTop: 18 }}>
                    {active.description}
                  </Txt>
                ) : null}
              </>
            ) : null}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  searchBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  side: { paddingVertical: 14, paddingHorizontal: 6, alignItems: "center", gap: 6 },
  sideBar: { position: "absolute", left: 0, top: 14, bottom: 14, width: 3, borderRadius: 2 },
  allRow: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: radius.lg },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  child: { width: "47%", flexGrow: 1, alignItems: "center", gap: 6, paddingVertical: 14, paddingHorizontal: 8, borderRadius: radius.lg },
  childIcon: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});
