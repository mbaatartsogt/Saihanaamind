import { router } from "expo-router";
import { Heart, LogIn } from "lucide-react-native";
import { FlatList, RefreshControl, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProductCard } from "@/components/ProductCard";
import { EmptyState, ErrorState, Loading, Txt } from "@/components/ui";
import { useWishlist } from "@/features/account";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api";
import { useTheme } from "@/lib/theme";

export default function WishlistScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: user, isPending: userPending } = useMe();
  const { data, isPending, isError, error, refetch, isFetching } = useWishlist();
  const colWidth = (width - 40 - 12) / 2;

  const header = (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 12 }}>
      <Txt variant="display" accessibilityRole="header">
        Хадгалсан
      </Txt>
      {data?.length ? <Txt tone="muted">{data.length} бараа</Txt> : null}
    </View>
  );

  if (userPending) return <Loading />;
  if (!user)
    return (
      <View style={{ flex: 1, backgroundColor: c.canvas }}>
        {header}
        <EmptyState icon={LogIn} title="Нэвтэрч хадгалаарай" text="Таалагдсан бараагаа хадгалж, дараа нь хялбар олоорой." action="Нэвтрэх" onAction={() => router.push("/login")} />
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      {isError ? (
        <>
          {header}
          <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
        </>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(p) => p.id}
          numColumns={2}
          ListHeaderComponent={header}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 20 }}
          contentContainerStyle={{ gap: 22, paddingBottom: 32 }}
          renderItem={({ item }) => <ProductCard product={item} width={colWidth} />}
          refreshControl={<RefreshControl refreshing={isFetching && !isPending} onRefresh={() => void refetch()} tintColor={c.volt} />}
          ListEmptyComponent={
            isPending ? (
              <Loading />
            ) : (
              <EmptyState icon={Heart} title="Хадгалсан бараа алга" text="Барааны зүрхэн тэмдгийг дарж хадгална." action="Бараа үзэх" onAction={() => router.navigate("/")} />
            )
          }
        />
      )}
    </View>
  );
}
