import { PRODUCT_SORT_LABELS, PRODUCT_SORTS, formatMNT, type ProductFacets, type ProductSort } from "@volt/shared";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowDownUp, ArrowLeft, Clock3, SearchX, SlidersHorizontal, X } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, FlatList, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { Button, Chip, EmptyState, ErrorState, IconButton, Input, Sheet, Txt } from "@/components/ui";
import { useProductList, useSuggest, type ListQuery } from "@/features/catalog";
import { ApiError, getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { local } from "@/lib/storage";
import { radius, useTheme } from "@/lib/theme";

const RECENT_KEY = "sm-recent-searches";
const csv = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v.join(",") : v;
  const list = s?.split(",").filter(Boolean);
  return list?.length ? list : undefined;
};
const bool = (v: string | string[] | undefined) => (v === "true" || v === "1" ? true : undefined);
const num = (v: string | string[] | undefined) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : undefined);

type Params = Record<string, string | string[] | undefined>;

function queryFromParams(p: Params): ListQuery {
  return {
    q: typeof p.q === "string" ? p.q : undefined,
    category: typeof p.category === "string" ? p.category : undefined,
    brand: csv(p.brand),
    ram: csv(p.ram),
    storage: csv(p.storage),
    color: csv(p.color),
    minPrice: num(p.minPrice),
    maxPrice: num(p.maxPrice),
    onSale: bool(p.onSale),
    inStock: bool(p.inStock),
    featured: bool(p.featured),
    sort: (PRODUCT_SORTS as readonly string[]).includes(String(p.sort)) ? (p.sort as ProductSort) : "newest",
  };
}

const listLen = (v: string | string[] | undefined) => (Array.isArray(v) ? v.length : v ? 1 : 0);
const filterCount = (q: ListQuery) =>
  listLen(q.brand) + listLen(q.ram) + listLen(q.storage) + listLen(q.color) + (q.minPrice != null || q.maxPrice != null ? 1 : 0);

export default function SearchScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<Params>();
  const [query, setQuery] = useState<ListQuery>(() => queryFromParams(params));
  const [text, setText] = useState(query.q ?? "");
  const [typing, setTyping] = useState(params.focus === "1");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    local.get<string[]>(RECENT_KEY, []).then(setRecent);
  }, []);

  const list = useProductList(query);
  const suggest = useSuggest(typing ? text : "");
  const first = list.data?.pages[0];
  const items = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data]);
  const colWidth = (width - 40 - 12) / 2;

  const submit = (term: string) => {
    const q = term.trim();
    Keyboard.dismiss();
    setTyping(false);
    setText(q);
    setQuery((prev) => ({ ...prev, q: q || undefined }));
    if (q) {
      const next = [q, ...recent.filter((r) => r !== q)].slice(0, 8);
      setRecent(next);
      local.set(RECENT_KEY, next);
    }
  };

  const title = first?.category?.name ?? (query.q ? `“${query.q}”` : query.onSale ? "Хямдралтай бараа" : listLen(query.brand) === 1 ? first?.facets.brands.find((b) => b.value === asList(query.brand)![0])?.label ?? "Бараа" : "Бүх бараа");
  const fc = filterCount(query);

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas, paddingTop: insets.top }}>
      {/* Хайлтын мөр */}
      <View style={styles.searchRow}>
        <IconButton icon={ArrowLeft} label="Буцах" tone="none" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
        <View style={[styles.inputWrap, { backgroundColor: c.surface }]}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={(t) => {
              setText(t);
              setTyping(true);
            }}
            onFocus={() => setTyping(true)}
            onSubmitEditing={() => submit(text)}
            autoFocus={params.focus === "1"}
            placeholder="Бараа, брэнд хайх"
            placeholderTextColor={c.muted}
            returnKeyType="search"
            accessibilityLabel="Хайх"
            style={{ flex: 1, color: c.ink, fontSize: 16, height: 44 }}
          />
          {text ? (
            <Pressable
              onPress={() => {
                setText("");
                inputRef.current?.focus();
              }}
              accessibilityLabel="Цэвэрлэх"
              hitSlop={8}
            >
              <X size={18} color={c.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {typing ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
          {text.trim().length < 2 ? (
            recent.length > 0 ? (
              <View style={{ marginTop: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                  <Txt variant="label">Сүүлд хайсан</Txt>
                  <Pressable
                    onPress={() => {
                      setRecent([]);
                      local.set(RECENT_KEY, []);
                    }}
                  >
                    <Txt variant="small" tone="volt">
                      Цэвэрлэх
                    </Txt>
                  </Pressable>
                </View>
                {recent.map((r) => (
                  <Pressable key={r} onPress={() => submit(r)} style={styles.recent}>
                    <Clock3 size={16} color={c.muted} />
                    <Txt>{r}</Txt>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Txt tone="muted" style={{ marginTop: 16 }}>
                Барааны нэр, брэнд, загвар бичнэ үү. Жишээ нь: iPhone, Anker, power bank
              </Txt>
            )
          ) : (
            <>
              {suggest.data?.categories.map((cat) => (
                <Pressable key={cat.id} onPress={() => router.replace({ pathname: "/search", params: { category: cat.slug } })} style={styles.recent}>
                  <Txt tone="muted" variant="small">
                    Ангилал
                  </Txt>
                  <Txt style={{ fontWeight: "600" }}>{cat.name}</Txt>
                </Pressable>
              ))}
              {suggest.data?.brands.map((b) => (
                <Pressable key={b.id} onPress={() => router.replace({ pathname: "/search", params: { brand: b.slug } })} style={styles.recent}>
                  <Txt tone="muted" variant="small">
                    Брэнд
                  </Txt>
                  <Txt style={{ fontWeight: "600" }}>{b.name}</Txt>
                </Pressable>
              ))}
              {suggest.data?.products.map((p) => (
                <Pressable key={p.id} onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: p.slug } })} style={styles.sugProduct}>
                  <View style={[styles.sugImg, { backgroundColor: c.surface }]}>
                    {p.image ? <Image source={assetUrl(p.image.url)} contentFit="contain" style={{ width: 40, height: 40 }} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt numberOfLines={1} style={{ fontWeight: "500" }}>
                      {p.name}
                    </Txt>
                    <Txt variant="small" tone={p.compareAtPrice ? "sale" : "muted"}>
                      {formatMNT(p.price)}
                    </Txt>
                  </View>
                </Pressable>
              ))}
              <Button title={`“${text.trim()}” гэж хайх`} variant="soft" onPress={() => submit(text)} style={{ marginTop: 16 }} />
              {suggest.isFetching ? <ActivityIndicator color={c.volt} style={{ marginTop: 12 }} /> : null}
            </>
          )}
        </ScrollView>
      ) : (
        <>
          {/* Шүүлтүүр, эрэмбэ */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 8, alignItems: "center" }}
            style={{ flexGrow: 0, flexShrink: 0, height: 50 }}
          >
            <Chip icon={SlidersHorizontal} label={fc ? `Шүүлтүүр · ${fc}` : "Шүүлтүүр"} active={fc > 0} onPress={() => setFilterOpen(true)} />
            <Chip icon={ArrowDownUp} label={PRODUCT_SORT_LABELS[query.sort ?? "newest"]} onPress={() => setSortOpen(true)} />
            <Chip label="Хямдралтай" active={!!query.onSale} onPress={() => setQuery((q) => ({ ...q, onSale: q.onSale ? undefined : true }))} />
            <Chip label="Нөөцтэй" active={!!query.inStock} onPress={() => setQuery((q) => ({ ...q, inStock: q.inStock ? undefined : true }))} />
          </ScrollView>

          {list.isError && list.error instanceof ApiError && list.error.status === 404 ? (
            <EmptyState icon={SearchX} title="Ангилал олдсонгүй" text="Энэ ангилал устсан эсвэл холбоос буруу байна." action="Бүх ангилал" onAction={() => router.replace("/categories")} />
          ) : list.isError ? (
            <ErrorState message={getErrorMessage(list.error)} onRetry={() => list.refetch()} />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(p) => p.id}
              numColumns={2}
              columnWrapperStyle={{ gap: 12, paddingHorizontal: 20 }}
              contentContainerStyle={{ gap: 22, paddingBottom: insets.bottom + 32 }}
              renderItem={({ item }) => <ProductCard product={item} width={colWidth} />}
              onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
              onEndReachedThreshold={0.6}
              ListHeaderComponent={
                <View style={{ paddingHorizontal: 20, paddingTop: 4 }}>
                  <Txt variant="heading" numberOfLines={2}>
                    {title}
                  </Txt>
                  {first ? (
                    <Txt variant="small" tone="muted" style={{ marginTop: 2 }}>
                      {first.total} бараа
                    </Txt>
                  ) : null}
                  {first?.category?.children.length ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 12 }}>
                      {first.category.children.map((ch) => (
                        <Chip key={ch.id} label={ch.name} onPress={() => setQuery((q) => ({ ...q, category: ch.slug }))} />
                      ))}
                    </ScrollView>
                  ) : null}
                </View>
              }
              ListEmptyComponent={
                list.isPending ? (
                  <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 20 }}>
                    <ProductCardSkeleton width={colWidth} />
                    <ProductCardSkeleton width={colWidth} />
                  </View>
                ) : (
                  <EmptyState
                    icon={SearchX}
                    title="Бараа олдсонгүй"
                    text="Шүүлтүүрээ багасгах эсвэл өөр үгээр хайж үзнэ үү."
                    action={fc || query.onSale || query.inStock ? "Шүүлтүүр арилгах" : undefined}
                    onAction={() => setQuery((q) => ({ q: q.q, category: q.category, sort: q.sort }))}
                  />
                )
              }
              ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={c.volt} style={{ marginTop: 8 }} /> : undefined}
            />
          )}
        </>
      )}

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} title="Эрэмбэлэх">
        {PRODUCT_SORTS.map((s) => (
          <Pressable
            key={s}
            onPress={() => {
              setQuery((q) => ({ ...q, sort: s }));
              setSortOpen(false);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: query.sort === s }}
            style={[styles.option, { borderColor: c.line }]}
          >
            <Txt style={{ fontWeight: query.sort === s ? "600" : "400" }}>{PRODUCT_SORT_LABELS[s]}</Txt>
            {query.sort === s ? <View style={[styles.dot, { backgroundColor: c.volt }]} /> : null}
          </Pressable>
        ))}
      </Sheet>

      {first && filterOpen ? (
        <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} facets={first.facets} query={query} onApply={(q) => setQuery(q)} total={first.total} />
      ) : null}
    </View>
  );
}

const asList = (v: string | string[] | undefined) => (typeof v === "string" ? v.split(",") : v);

function toggleIn(list: string[] | undefined, v: string) {
  const s = new Set(list);
  if (s.has(v)) s.delete(v);
  else s.add(v);
  return s.size ? [...s] : undefined;
}

function FilterSheet({
  open,
  onClose,
  facets,
  query,
  onApply,
  total,
}: {
  open: boolean;
  onClose: () => void;
  facets: ProductFacets;
  query: ListQuery;
  onApply: (q: ListQuery) => void;
  total: number;
}) {
  const { c } = useTheme();
  // Нээгдэх бүрт шинээр mount хийгдэнэ → одоогийн шүүлтүүрээс эхэлнэ
  const [draft, setDraft] = useState(query);
  const [min, setMin] = useState(query.minPrice?.toString() ?? "");
  const [max, setMax] = useState(query.maxPrice?.toString() ?? "");

  const group = (title: string, key: "brand" | "ram" | "storage" | "color", options: ProductFacets["brands"]) =>
    options.length > 0 ? (
      <View style={{ marginTop: 18 }}>
        <Txt variant="label" style={{ marginBottom: 10 }}>
          {title}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {options.map((o) => {
            const on = asList(draft[key])?.includes(o.value) ?? false;
            return (
              <Pressable
                key={o.value}
                onPress={() => setDraft((d) => ({ ...d, [key]: toggleIn(asList(d[key]), o.value) }))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={[styles.facet, { borderColor: on ? c.ink : c.line, backgroundColor: on ? c.ink : c.canvas }]}
              >
                {o.hex ? <View style={[styles.swatch, { backgroundColor: o.hex, borderColor: c.line }]} /> : null}
                <Text style={{ color: on ? c.canvas : c.ink, fontSize: 13.5 }}>{o.label}</Text>
                <Text style={{ color: on ? c.canvas : c.muted, fontSize: 12 }}>{o.count}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    ) : null;

  const apply = () => {
    const minPrice = min ? Number(min) : undefined;
    const maxPrice = max ? Number(max) : undefined;
    onApply({ ...draft, minPrice, maxPrice: minPrice != null && maxPrice != null && maxPrice < minPrice ? undefined : maxPrice });
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Шүүлтүүр"
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            title="Арилгах"
            variant="outline"
            onPress={() => {
              setDraft({ ...draft, brand: undefined, ram: undefined, storage: undefined, color: undefined });
              setMin("");
              setMax("");
            }}
            style={{ flex: 1 }}
          />
          <Button title={`Харах (${total})`} onPress={apply} style={{ flex: 2 }} />
        </View>
      }
    >
      {group("Брэнд", "brand", facets.brands)}
      {group("Санах ой (RAM)", "ram", facets.ram)}
      {group("Багтаамж", "storage", facets.storage)}
      {group("Өнгө", "color", facets.colors)}
      <View style={{ marginTop: 18 }}>
        <Txt variant="label" style={{ marginBottom: 10 }}>
          Үнэ ({formatMNT(facets.price.min)} – {formatMNT(facets.price.max)})
        </Txt>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <Input value={min} onChangeText={(t) => setMin(t.replace(/\D/g, ""))} placeholder="Доод" keyboardType="number-pad" style={{ flex: 1 }} accessibilityLabel="Доод үнэ" />
          <Txt tone="muted">—</Txt>
          <Input value={max} onChangeText={(t) => setMax(t.replace(/\D/g, ""))} placeholder="Дээд" keyboardType="number-pad" style={{ flex: 1 }} accessibilityLabel="Дээд үнэ" />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  inputWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: radius.full, paddingHorizontal: 16, marginRight: 8 },
  recent: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  sugProduct: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  sugImg: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  option: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 9, height: 9, borderRadius: 5 },
  facet: { flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1 },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: StyleSheet.hairlineWidth },
});
