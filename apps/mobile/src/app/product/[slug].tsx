import { formatDate, formatMNT, MAX_QTY_PER_ITEM, type ProductDetail, type VariantDto } from "@volt/shared";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { BadgeCheck, Check, GitCompareArrows, PackageX, Share2, ShieldCheck, Truck, Wallet } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProductRail } from "@/components/ProductRail";
import { WishlistButton } from "@/components/ProductCard";
import { toast } from "@/components/Toast";
import { Button, Divider, EmptyState, ErrorState, IconButton, Loading, Price, QuantityStepper, RatingSummary, Skeleton, Stars, Txt } from "@/components/ui";
import { useMe } from "@/features/auth";
import { useCartActions } from "@/features/cart";
import { useProduct, useRelated, useReviews, type ReviewSort } from "@/features/catalog";
import { ApiError, getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";
import { AXIS_LABEL, defaultVariant, optionState, pickVariant, visibleAxes } from "@/lib/variants";
import { MAX_COMPARE, useCompare } from "@/stores/compare";

function Gallery({ images, name }: { images: ProductDetail["images"]; name: string }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  if (images.length === 0) return <View style={{ width, height: width, backgroundColor: c.surface }} />;
  return (
    <View>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        keyExtractor={(img, i) => img.url + i}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width, height: width, backgroundColor: c.surface }}>
            <Image source={assetUrl(item.url)} accessibilityLabel={item.alt || name} contentFit="contain" style={{ flex: 1, margin: width * 0.1 }} transition={150} />
          </View>
        )}
      />
      {images.length > 1 ? (
        <View style={styles.dots} accessibilityLabel={`Зураг ${index + 1} / ${images.length}`}>
          {images.map((_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i === index ? c.ink : c.line, width: i === index ? 18 : 6 }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function VariantPicker({ variants, selected, onSelect }: { variants: VariantDto[]; selected: VariantDto; onSelect: (v: VariantDto) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 20 }}>
      {visibleAxes(variants).map((axis) => {
        const options = [...new Map(variants.filter((v) => v[axis]).map((v) => [v[axis]!, v])).values()];
        return (
          <View key={axis}>
            <Txt variant="label" style={{ marginBottom: 10 }}>
              {AXIS_LABEL[axis]}
              {axis === "color" ? <Text style={{ color: c.muted, fontWeight: "400" }}>  {selected.color}</Text> : null}
            </Txt>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {options.map((opt) => {
                const value = opt[axis]!;
                const active = selected[axis] === value;
                const { match, soldOut, dim } = optionState(variants, selected, axis, value);
                if (axis === "color") {
                  return (
                    <Pressable
                      key={value}
                      onPress={() => onSelect(pickVariant(variants, selected, axis, value))}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={`${value}${soldOut ? " (дууссан)" : ""}`}
                      style={[styles.swatchRing, { borderColor: active ? c.ink : c.line, borderWidth: active ? 2 : 1 }]}
                    >
                      <View style={[styles.swatch, { backgroundColor: opt.colorHex ?? c.surface2, opacity: dim ? 0.4 : 1, borderColor: c.line }]}>
                        {active ? <Check size={16} color={isLight(opt.colorHex) ? "#15171c" : "#fff"} strokeWidth={2.5} /> : null}
                      </View>
                    </Pressable>
                  );
                }
                return (
                  <Pressable
                    key={value}
                    onPress={() => onSelect(pickVariant(variants, selected, axis, value))}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[styles.option, { borderColor: active ? c.ink : c.line, borderWidth: active ? 2 : 1 }]}
                  >
                    <Text style={{ color: dim && !active ? c.muted : c.ink, fontSize: 15, fontWeight: "600", textDecorationLine: soldOut ? "line-through" : "none" }}>
                      {value}
                    </Text>
                    {match ? <Text style={{ color: c.muted, fontSize: 12 }}>₮{match.price.toLocaleString("en-US")}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Өнгө цайвар эсэх (сонгосон тэмдгийг харагдахуйц болгох) */
function isLight(hex: string | null) {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return true;
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 160;
}

function StockLabel({ v }: { v: VariantDto }) {
  if (v.stockStatus === "out_of_stock") return <Txt tone="sale" variant="small">Дууссан</Txt>;
  if (v.stockStatus === "low_stock") return <Txt tone="warning" variant="small">Цөөн үлдсэн — {v.stock} ширхэг</Txt>;
  return <Txt tone="success" variant="small">Нөөцөд байгаа</Txt>;
}

const REVIEW_SORT_LABELS: Record<ReviewSort, string> = { newest: "Шинэ", highest: "Өндөр үнэлгээ", lowest: "Бага үнэлгээ" };

function Reviews({ slug, name }: { slug: string; name: string }) {
  const { c } = useTheme();
  const [sort, setSort] = useState<ReviewSort>("newest");
  const { data: user } = useMe();
  const q = useReviews(slug, sort);
  const first = q.data?.pages[0];
  if (q.isPending) return <Skeleton style={{ height: 120 }} />;
  if (!first) return null;
  const { summary } = first;
  const reviews = q.data!.pages.flatMap((p) => p.items);

  return (
    <View>
      <View style={{ flexDirection: "row", gap: 20, alignItems: "center" }}>
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 44, fontWeight: "700", color: c.ink, letterSpacing: -1.5 }}>{summary.average.toFixed(1)}</Text>
          <Stars value={summary.average} size={14} />
          <Txt variant="caption" tone="muted" style={{ marginTop: 4 }}>
            {summary.count} сэтгэгдэл
          </Txt>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          {([5, 4, 3, 2, 1] as const).map((n) => {
            const cnt = summary.distribution[n];
            const pct = summary.count ? (cnt / summary.count) * 100 : 0;
            return (
              <View key={n} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Txt variant="caption" tone="muted" style={{ width: 10 }}>
                  {n}
                </Txt>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.surface2, overflow: "hidden" }}>
                  <View style={{ width: `${pct}%`, height: "100%", backgroundColor: "#f5a524" }} />
                </View>
                <Txt variant="caption" tone="muted" style={{ width: 22, textAlign: "right" }}>
                  {cnt}
                </Txt>
              </View>
            );
          })}
        </View>
      </View>

      <Button
        title={user ? "Сэтгэгдэл бичих" : "Нэвтэрч сэтгэгдэл бичих"}
        variant="outline"
        onPress={() => router.push(user ? { pathname: "/review/[slug]", params: { slug, name } } : "/login")}
        style={{ marginTop: 18 }}
      />

      {summary.count > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 18 }}>
          {(Object.keys(REVIEW_SORT_LABELS) as ReviewSort[]).map((s) => (
            <Pressable
              key={s}
              onPress={() => setSort(s)}
              style={{ paddingHorizontal: 12, height: 32, justifyContent: "center", borderRadius: radius.full, backgroundColor: s === sort ? c.ink : c.surface }}
            >
              <Text style={{ color: s === sort ? c.canvas : c.ink, fontSize: 13 }}>{REVIEW_SORT_LABELS[s]}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {reviews.map((r) => (
        <View key={r.id} style={{ paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Stars value={r.rating} size={13} />
            <Txt variant="caption" tone="muted">
              {formatDate(r.createdAt)}
            </Txt>
          </View>
          {r.title ? (
            <Txt style={{ fontWeight: "600", marginTop: 8 }}>{r.title}</Txt>
          ) : null}
          <Txt style={{ marginTop: 4 }}>{r.comment}</Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
            <Txt variant="caption" tone="muted">
              {r.author}
            </Txt>
            {r.isVerifiedPurchase ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <BadgeCheck size={13} color={c.success} />
                <Txt variant="caption" tone="success">
                  Худалдан авсан
                </Txt>
              </View>
            ) : null}
          </View>
        </View>
      ))}
      {q.hasNextPage ? (
        <Button title="Цааш үзэх" variant="ghost" loading={q.isFetchingNextPage} onPress={() => q.fetchNextPage()} style={{ marginTop: 8 }} />
      ) : null}
    </View>
  );
}

export default function ProductScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: product, isPending, isError, error, refetch } = useProduct(slug);
  const { data: related, isPending: relatedPending } = useRelated(slug);
  const { add } = useCartActions();
  const compare = useCompare();
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qtyState, setQtyState] = useState<{ variantId: string | null; qty: number }>({ variantId: null, qty: 1 });
  const [intent, setIntent] = useState<"add" | "buy">("add");

  const selected = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find((v) => v.id === variantId) ?? defaultVariant(product.variants);
  }, [product, variantId]);

  const images = useMemo(() => {
    if (!product) return [];
    const forColor = product.images.filter((i) => i.color && i.color === selected?.color);
    return forColor.length ? forColor : product.images;
  }, [product, selected?.color]);


  if (isError) {
    if (error instanceof ApiError && error.status === 404)
      return <EmptyState icon={PackageX} title="Бараа олдсонгүй" text="Энэ бараа устсан эсвэл холбоос буруу байна." action="Нүүр хуудас" onAction={() => router.replace("/")} />;
    return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />;
  }
  if (isPending || !product || !selected) return <Loading />;

  // Хувилбар солигдоход тоо 1 болно
  const qty = qtyState.variantId === selected.id ? qtyState.qty : 1;
  const setQty = (n: number) => setQtyState({ variantId: selected.id, qty: n });
  const soldOut = selected.stockStatus === "out_of_stock";
  const maxQty = Math.min(selected.stock, MAX_QTY_PER_ITEM);
  const inCompare = compare.items.some((i) => i.id === product.id);

  const addToCart = (buyNow = false) => {
    setIntent(buyNow ? "buy" : "add");
    add.mutate(
      { variantId: selected.id, quantity: qty, maxQuantity: maxQty },
      {
        onSuccess: () => {
          if (buyNow) router.navigate("/cart");
          else
            toast.success("Сагсанд нэмэгдлээ", {
              description: `${product.name} — ${selected.name}`,
              action: { label: "Сагс", onPress: () => router.navigate("/cart") },
            });
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  const toggleCompare = () => {
    const res = compare.toggle({ id: product.id, slug: product.slug, name: product.name, image: product.image?.url ?? null, category: product.category.name });
    if (res === "full") toast.error(`Хамгийн ихдээ ${MAX_COMPARE} бараа харьцуулна`);
    else if (res === "added") toast.success("Харьцуулахад нэмлээ", { action: { label: "Харах", onPress: () => router.push("/compare") } });
  };

  const share = () => Share.share({ message: `${product.name} — ${formatMNT(selected.price)}, SaihanaaMind` }).catch(() => undefined);

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <IconButton icon={Share2} label="Хуваалцах" onPress={share} size={36} tone="canvas" />
              <WishlistButton productId={product.id} size={36} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <Gallery images={images} name={product.name} />

        <View style={{ padding: 20, gap: 6 }}>
          <Txt variant="small" tone="muted" style={{ fontWeight: "500" }}>
            {product.brand.name}
          </Txt>
          <Txt variant="display" style={{ fontSize: 26, lineHeight: 31 }} accessibilityRole="header">
            {product.name}
          </Txt>
          <RatingSummary value={product.avgRating} count={product.reviewCount} />
          {product.shortDescription ? (
            <Txt tone="muted" style={{ marginTop: 4 }}>
              {product.shortDescription}
            </Txt>
          ) : null}

          <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Price price={selected.price} compareAtPrice={selected.compareAtPrice} size="lg" />
            {selected.discountPercent > 0 ? (
              <View style={{ backgroundColor: c.sale, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>-{selected.discountPercent}%</Text>
              </View>
            ) : null}
          </View>
          <StockLabel v={selected} />

          <Divider style={{ marginVertical: 18 }} />
          <VariantPicker variants={product.variants} selected={selected} onSelect={(v) => setVariantId(v.id)} />

          <Pressable onPress={toggleCompare} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 20 }}>
            <GitCompareArrows size={17} color={inCompare ? c.volt : c.muted} />
            <Txt tone={inCompare ? "volt" : "muted"} style={{ fontWeight: "500" }}>
              {inCompare ? "Харьцуулахад нэмсэн" : "Харьцуулах"}
            </Txt>
          </Pressable>

          <View style={[styles.infoBox, { backgroundColor: c.surface }]}>
            {[
              { Icon: Truck, t: "Хүргэлт", d: "УБ 24 цагт, орон нутаг 2–5 хоног" },
              { Icon: ShieldCheck, t: "Баталгаа", d: "Албан ёсны, НӨАТ-ын баримттай" },
              { Icon: Wallet, t: "Төлбөр", d: "QPay, карт, MonPay, StorePay" },
            ].map(({ Icon, t, d }) => (
              <View key={t} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <View style={[styles.infoIcon, { backgroundColor: c.canvas }]}>
                  <Icon size={18} color={c.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: "600", fontSize: 14 }}>{t}</Txt>
                  <Txt variant="small" tone="muted">
                    {d}
                  </Txt>
                </View>
              </View>
            ))}
          </View>

          <Txt variant="heading" style={{ marginTop: 32 }}>
            Тайлбар
          </Txt>
          {product.description.split(/\n{2,}/).map((p, i) => (
            <Txt key={i} style={{ marginTop: 10, lineHeight: 23 }}>
              {p}
            </Txt>
          ))}

          {product.specs.length > 0 ? (
            <>
              <Txt variant="heading" style={{ marginTop: 32 }}>
                Техникийн үзүүлэлт
              </Txt>
              {product.specs.map((g) => (
                <View key={g.group} style={{ marginTop: 14 }}>
                  <Txt variant="label" tone="muted" style={{ marginBottom: 4 }}>
                    {g.group}
                  </Txt>
                  {g.items.map((s) => (
                    <View key={s.key} style={[styles.specRow, { borderColor: c.line }]}>
                      <Txt tone="muted" style={{ width: "42%" }}>
                        {s.key}
                      </Txt>
                      <Txt style={{ flex: 1 }}>{s.value}</Txt>
                    </View>
                  ))}
                </View>
              ))}
            </>
          ) : null}

          <Txt variant="heading" style={{ marginTop: 32, marginBottom: 14 }}>
            Сэтгэгдэл
          </Txt>
          <Reviews slug={product.slug} name={product.name} />
        </View>

        <ProductRail title="Төстэй бараа" products={related} loading={relatedPending} />
      </ScrollView>

      {/* Доод товчнууд */}
      <View style={[styles.bar, { backgroundColor: c.canvas, borderColor: c.line, paddingBottom: insets.bottom + 10 }]}>
        {!soldOut ? <QuantityStepper value={qty} max={Math.max(1, maxQty)} onChange={setQty} /> : null}
        <Button
          title={soldOut ? "Дууссан" : "Сагсанд"}
          variant="outline"
          disabled={soldOut}
          loading={add.isPending && intent === "add"}
          onPress={() => addToCart(false)}
          style={{ flex: 1 }}
        />
        <Button
          title="Шууд авах"
          variant="primary"
          disabled={soldOut}
          loading={add.isPending && intent === "buy"}
          onPress={() => addToCart(true)}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: "row", justifyContent: "center", gap: 5, position: "absolute", bottom: 14, alignSelf: "center" },
  dot: { height: 6, borderRadius: 3 },
  swatchRing: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", borderWidth: StyleSheet.hairlineWidth },
  option: { minWidth: 96, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md },
  infoBox: { marginTop: 24, borderRadius: radius.xl, padding: 16, gap: 14 },
  infoIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  specRow: { flexDirection: "row", gap: 12, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
