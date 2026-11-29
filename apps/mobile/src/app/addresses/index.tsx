import { formatPhone, MAX_ADDRESSES_PER_USER, type Address } from "@volt/shared";
import { router } from "expo-router";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react-native";
import { Alert, FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { toast } from "@/components/Toast";
import { Badge, Button, Card, EmptyState, ErrorState, Loading, Txt } from "@/components/ui";
import { useAddresses, useDeleteAddress, useSetDefaultAddress } from "@/features/account";
import { getErrorMessage } from "@/lib/api";
import { useTheme } from "@/lib/theme";

function AddressCard({ a }: { a: Address }) {
  const { c } = useTheme();
  const del = useDeleteAddress();
  const setDefault = useSetDefaultAddress();

  const remove = () => {
    const run = () =>
      del.mutate(a.id, { onSuccess: () => toast.success("Хаяг устгагдлаа"), onError: (e) => toast.error(getErrorMessage(e)) });
    if (Platform.OS === "web") run();
    else
      Alert.alert("Хаяг устгах уу?", `${a.label || a.city}, ${a.detail}`, [
        { text: "Болих", style: "cancel" },
        { text: "Устгах", style: "destructive", onPress: run },
      ]);
  };

  return (
    <Card style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Txt variant="title" style={{ flex: 1 }}>
          {a.label || a.city}
        </Txt>
        {a.isDefault ? <Badge label="Үндсэн" tone="volt" /> : null}
      </View>
      <Txt tone="muted">
        {a.city}, {a.district}
        {a.khoroo ? `, ${a.khoroo}` : ""}, {a.detail}
      </Txt>
      <Txt variant="small">
        {a.fullName}, {formatPhone(a.phone)}
      </Txt>
      <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
        <Button title="Засах" size="sm" variant="outline" icon={Pencil} onPress={() => router.push({ pathname: "/addresses/edit", params: { id: a.id } })} />
        {!a.isDefault ? (
          <Button
            title="Үндсэн болгох"
            size="sm"
            variant="ghost"
            icon={Star}
            loading={setDefault.isPending}
            onPress={() => setDefault.mutate(a.id, { onError: (e) => toast.error(getErrorMessage(e)) })}
          />
        ) : null}
        <View style={{ flex: 1 }} />
        <Pressable onPress={remove} accessibilityRole="button" accessibilityLabel="Устгах" hitSlop={8} style={{ padding: 8 }}>
          <Trash2 size={18} color={c.sale} />
        </Pressable>
      </View>
    </Card>
  );
}

export default function AddressesScreen() {
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, error, refetch } = useAddresses();
  if (isPending) return <Loading />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />;
  const full = (data?.length ?? 0) >= MAX_ADDRESSES_PER_USER;

  return (
    <FlatList
      data={data}
      keyExtractor={(a) => a.id}
      contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: insets.bottom + 32 }}
      renderItem={({ item }) => <AddressCard a={item} />}
      ListEmptyComponent={
        <EmptyState icon={MapPin} title="Хаяг нэмээгүй байна" text="Хаягаа нэг удаа нэмэхэд дараагийн захиалгад хадгалагдана." />
      }
      ListFooterComponent={
        <Button
          title={full ? `Хамгийн ихдээ ${MAX_ADDRESSES_PER_USER} хаяг` : "Шинэ хаяг нэмэх"}
          icon={Plus}
          variant={data?.length ? "outline" : "primary"}
          disabled={full}
          onPress={() => router.push("/addresses/edit")}
          style={{ marginTop: 4 }}
        />
      }
    />
  );
}
