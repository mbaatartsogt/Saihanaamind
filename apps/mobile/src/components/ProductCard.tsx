import { MAX_QTY_PER_ITEM, type ProductCard as ProductCardData } from "@volt/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Heart, Plus } from "lucide-react-native";
import { memo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useCartActions } from "@/features/cart";
import { useToggleWishlist, useWishlistIds } from "@/features/account";
import { getErrorMessage } from "@/lib/api";
import { assetUrl } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";
import { toast } from "./Toast";
import { Badge, Price, RatingSummary, Skeleton, Txt } from "./ui";

export function WishlistButton({ productId, size = 34 }: { productId: string; size?: number }) {
  const ids = useWishlistIds();
  const toggle = useToggleWishlist();
  const saved = ids.has(productId);
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => toggle(productId, saved)}
      accessibilityRole="button"
      accessibilityLabel={saved ? "Хадгалсан бараанаас хасах" : "Хадгалах"}
      accessibilityState={{ selected: saved }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: c.canvas, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Heart size={size * 0.5} color={saved ? c.sale : c.ink} fill={saved ? c.sale : "transparent"} strokeWidth={1.9} />
    </Pressable>
  );
}

function QuickAdd({ product }: { product: ProductCardData }) {
  const { add } = useCartActions();
  const { c } = useTheme();
  const quick = product.quickAdd;
  if (!quick) return null;
  return (
    <Pressable
      onPress={() =>
        add.mutate(
          { variantId: quick.variantId, quantity: 1, maxQuantity: Math.min(quick.stock, MAX_QTY_PER_ITEM) },
          {
            onSuccess: () =>
              toast.success("Сагсанд нэмэгдлээ", { description: product.name, action: { label: "Сагс", onPress: () => router.navigate("/cart") } }),
            onError: (err) => toast.error(getErrorMessage(err)),
          },
        )
      }
      disabled={add.isPending}
      accessibilityRole="button"
      accessibilityLabel={`${product.name} — сагсанд нэмэх`}
      hitSlop={6}
      style={({ pressed }) => [styles.round, styles.quick, { backgroundColor: c.ink, opacity: pressed ? 0.8 : 1 }]}
    >
      {add.isPending ? <ActivityIndicator size="small" color={c.canvas} /> : <Plus size={20} color={c.canvas} strokeWidth={2.2} />}
    </Pressable>
  );
}

/** Бараан карт — вэбийн ProductCard-тай ижил мэдээлэл */
export const ProductCard = memo(function ProductCard({ product, width }: { product: ProductCardData; width?: number }) {
  const { c } = useTheme();
  const open = () => router.push({ pathname: "/product/[slug]", params: { slug: product.slug } });
  return (
    <View style={{ width }}>
      <View>
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={product.name}>
        {({ pressed }) => (
          <View style={[styles.imageBox, { backgroundColor: c.surface, opacity: pressed ? 0.9 : 1 }]}>
            {product.image ? (
              <Image
                source={assetUrl(product.image.url)}
                accessibilityLabel={product.image.alt}
                contentFit="contain"
                transition={150}
                style={[StyleSheet.absoluteFill, { margin: "10%", opacity: product.inStock ? 1 : 0.45 }]}
              />
            ) : null}
            <View style={styles.badges}>
              {product.discountPercent > 0 ? <Badge label={`-${product.discountPercent}%`} tone="sale" /> : null}
              {product.isNew && product.discountPercent === 0 ? <Badge label="Шинэ" tone="volt" /> : null}
              {!product.inStock ? <Badge label="Дууссан" tone="muted" /> : null}
            </View>
          </View>
        )}
      </Pressable>
      <View style={styles.heart}>
        <WishlistButton productId={product.id} />
      </View>
      <QuickAdd product={product} />
      </View>

      <Pressable onPress={open} style={{ paddingTop: 10, paddingHorizontal: 2, gap: 3 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Txt variant="caption" tone="muted" style={{ fontWeight: "500" }}>
          {product.brand.name}
        </Txt>
        <Txt numberOfLines={2} style={{ fontSize: 14, fontWeight: "500", lineHeight: 19, minHeight: 38 }}>
          {product.name}
        </Txt>
        {product.colors.length > 1 ? (
          <View style={{ flexDirection: "row", gap: 4, marginTop: 1 }}>
            {product.colors.slice(0, 5).map((col) => (
              <View key={col.name} style={[styles.swatch, { backgroundColor: col.hex ?? c.surface2, borderColor: c.line }]} />
            ))}
          </View>
        ) : null}
        <View style={{ marginTop: 3 }}>
          <Price price={product.price} compareAtPrice={product.compareAtPrice} from={product.hasPriceRange} size="sm" />
        </View>
        <RatingSummary value={product.avgRating} count={product.reviewCount} />
      </Pressable>
    </View>
  );
});

export function ProductCardSkeleton({ width }: { width?: number }) {
  return (
    <View style={{ width, gap: 8 }}>
      <Skeleton style={{ aspectRatio: 1, borderRadius: radius.xl }} />
      <Skeleton style={{ height: 11, width: "35%" }} />
      <Skeleton style={{ height: 14, width: "85%" }} />
      <Skeleton style={{ height: 16, width: "50%" }} />
    </View>
  );
}

const styles = StyleSheet.create({
  imageBox: { aspectRatio: 1, borderRadius: radius.xl, overflow: "hidden" },
  badges: { position: "absolute", top: 10, left: 10, gap: 5 },
  heart: { position: "absolute", top: 8, right: 8 },
  quick: { position: "absolute", right: 8, bottom: 8, width: 38, height: 38, borderRadius: 19 },
  round: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  swatch: { width: 11, height: 11, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth },
});
