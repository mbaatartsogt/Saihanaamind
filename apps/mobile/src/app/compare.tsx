import { formatMNT } from "@volt/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { GitCompareArrows, X } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, EmptyState, ErrorState, Loading, RatingSummary, Txt } from "@/components/ui";
import { useCompareProducts } from "@/features/catalog";
import { getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";
import { useCompare } from "@/stores/compare";

const COL = 150;
const LABEL = 116;

/** Харьцуулах хүснэгт — хэвтээ гүйлгэнэ, зүүн багана тогтмол */
export default function CompareScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const items = useCompare((s) => s.items);
  const remove = useCompare((s) => s.remove);
  const clear = useCompare((s) => s.clear);
  const ids = items.map((i) => i.id);
  const { data, isPending, isError, error, refetch } = useCompareProducts(ids);

  if (ids.length === 0)
    return <EmptyState icon={GitCompareArrows} title="Харьцуулах бараа алга" text="Барааны хуудсанд 'Харьцуулах'-ыг дарж 4 хүртэл бараа нэмнэ." action="Бараа үзэх" onAction={() => router.navigate("/")} />;
  if (isPending) return <Loading />;
  if (isError || !data) return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />;

  // Хадгалсан дарааллаар
  const products = ids.map((id) => data.products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  const rows = data.rows.map((r) => ({ ...r, values: ids.map((id) => r.values[data.products.findIndex((p) => p.id === id)] ?? null) }));
  const groups = [...new Set(rows.map((r) => r.group))];

  return (
    <ScrollView style={{ backgroundColor: c.canvas }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
        <View>
          {/* Бараа */}
          <View style={{ flexDirection: "row" }}>
            <View style={{ width: LABEL, justifyContent: "flex-end", paddingBottom: 8 }}>
              <Button title="Цэвэрлэх" variant="ghost" size="sm" onPress={clear} />
            </View>
            {products.map((p) => (
              <View key={p.id} style={{ width: COL, padding: 6 }}>
                <Pressable onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: p.slug } })} style={[styles.img, { backgroundColor: c.surface }]}>
                  {p.image ? <Image source={assetUrl(p.image.url)} contentFit="contain" style={{ width: "78%", height: "78%" }} /> : null}
                </Pressable>
                <Pressable onPress={() => remove(p.id)} accessibilityLabel={`${p.name} хасах`} hitSlop={8} style={[styles.remove, { backgroundColor: c.canvas }]}>
                  <X size={14} color={c.ink} />
                </Pressable>
                <Txt variant="caption" tone="muted" style={{ marginTop: 8 }}>
                  {p.brand.name}
                </Txt>
                <Txt variant="small" numberOfLines={2} style={{ fontWeight: "600", minHeight: 36 }}>
                  {p.name}
                </Txt>
                <Txt variant="small" tone={p.compareAtPrice ? "sale" : "ink"} style={{ fontWeight: "700", marginTop: 2 }}>
                  {formatMNT(p.price)}
                </Txt>
                <RatingSummary value={p.avgRating} count={p.reviewCount} />
              </View>
            ))}
          </View>

          {/* Үзүүлэлт */}
          {groups.map((g) => (
            <View key={g} style={{ marginTop: 18 }}>
              <Txt variant="label" tone="muted" style={{ marginBottom: 4 }}>
                {g}
              </Txt>
              {rows
                .filter((r) => r.group === g)
                .map((r) => {
                  const differs = new Set(r.values.map((v) => v ?? "—")).size > 1;
                  return (
                    <View key={r.key} style={[styles.row, { borderColor: c.line }]}>
                      <Txt variant="small" tone="muted" style={{ width: LABEL, paddingRight: 8 }}>
                        {r.key}
                      </Txt>
                      {r.values.map((v, i) => (
                        <Txt key={i} variant="small" style={{ width: COL, paddingHorizontal: 6, fontWeight: differs ? "600" : "400" }}>
                          {v ?? "—"}
                        </Txt>
                      ))}
                    </View>
                  );
                })}
            </View>
          ))}
        </View>
      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  img: { aspectRatio: 1, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  remove: { position: "absolute", top: 12, right: 12, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
