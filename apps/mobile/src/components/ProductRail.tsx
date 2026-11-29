import type { ProductCard as ProductCardData } from "@volt/shared";
import { FlatList, useWindowDimensions, View } from "react-native";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { SectionHeader } from "./ui";

/** Хэвтээ гүйдэг бараан эгнээ */
export function ProductRail({
  title,
  products,
  loading,
  onViewAll,
}: {
  title: string;
  products?: ProductCardData[];
  loading?: boolean;
  onViewAll?: () => void;
}) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(200, Math.round((width - 20 - 12) / 2.25));
  if (!loading && products && products.length === 0) return null;

  return (
    <View style={{ paddingTop: 28 }}>
      <SectionHeader title={title} action={onViewAll ? "Бүгд" : undefined} onAction={onViewAll} />
      {loading || !products ? (
        <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 20 }}>
          <ProductCardSkeleton width={cardWidth} />
          <ProductCardSkeleton width={cardWidth} />
        </View>
      ) : (
        <FlatList
          horizontal
          data={products}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
          snapToInterval={cardWidth + 12}
          decelerationRate="fast"
        />
      )}
    </View>
  );
}
