import { router, Stack, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddressForm } from "@/components/AddressForm";
import { Loading } from "@/components/ui";
import { useAddresses } from "@/features/account";
import { useMe } from "@/features/auth";
import { useTheme } from "@/lib/theme";

/** Хаяг нэмэх / засах (id байвал засна) */
export default function EditAddressScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, isPending } = useAddresses();
  // Шинэ хаягийн маягт хэрэглэгчийн нэр, утсаар бөглөгдөнө — профайл ачаалагдтал хүлээнэ
  const { isPending: mePending } = useMe();
  const address = id ? data?.find((a) => a.id === id) : undefined;

  if (mePending || (id && isPending)) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.canvas }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: address ? "Хаяг засах" : "Шинэ хаяг" }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <AddressForm address={address} onDone={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
