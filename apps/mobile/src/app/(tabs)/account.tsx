import { formatPhone } from "@volt/shared";
import { router, type Href } from "expo-router";
import { ChevronRight, GitCompareArrows, Info, LogOut, MapPin, Package, UserRound, type LucideIcon } from "lucide-react-native";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogoMark } from "@/components/Logo";
import { toast } from "@/components/Toast";
import { Button, Card, Loading, Txt } from "@/components/ui";
import { useLogout, useMe } from "@/features/auth";
import { useOrders } from "@/features/orders";
import { radius, useTheme } from "@/lib/theme";
import { useCompare } from "@/stores/compare";

function MenuItem({ icon: Icon, label, hint, href, onPress }: { icon: LucideIcon; label: string; hint?: string; href?: Href; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress ?? (() => href && router.push(href))}
      accessibilityRole="button"
      style={({ pressed }) => [styles.item, { opacity: pressed ? 0.65 : 1 }]}
    >
      <View style={[styles.itemIcon, { backgroundColor: c.canvas }]}>
        <Icon size={19} color={c.ink} strokeWidth={1.8} />
      </View>
      <Txt style={{ flex: 1, fontWeight: "500" }}>{label}</Txt>
      {hint ? (
        <Txt variant="small" tone="muted">
          {hint}
        </Txt>
      ) : null}
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  );
}

export default function AccountScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: user, isPending } = useMe();
  const { data: orders } = useOrders();
  const logout = useLogout();
  const compareCount = useCompare((s) => s.items.length);
  const pending = orders?.filter((o) => o.status === "PENDING").length ?? 0;

  const confirmLogout = () => {
    const run = () => logout.mutate(undefined, { onSettled: () => toast.success("Гарлаа") });
    if (Platform.OS === "web") run();
    else
      Alert.alert("Гарах уу?", undefined, [
        { text: "Болих", style: "cancel" },
        { text: "Гарах", style: "destructive", onPress: run },
      ]);
  };

  if (isPending) return <Loading />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.canvas }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 40 }}>
      <Txt variant="display" accessibilityRole="header">
        Миний
      </Txt>

      {user ? (
        <View style={[styles.profile, { backgroundColor: c.night }]}>
          <View style={[styles.avatar, { backgroundColor: c.volt }]}>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>{user.name.trim().slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }} numberOfLines={1}>
              {user.name}
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 13.5, marginTop: 2 }} numberOfLines={1}>
              {[user.phone ? formatPhone(user.phone) : null, user.email].filter(Boolean).join(" · ")}
            </Text>
          </View>
        </View>
      ) : (
        <View style={[styles.guest, { backgroundColor: c.night }]}>
          <LogoMark size={40} />
          <Text style={{ color: "#fff", fontSize: 19, fontWeight: "700", marginTop: 14 }}>SaihanaaMind-д тавтай морил</Text>
          <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 14, marginTop: 4, lineHeight: 20 }}>
            Нэвтэрч захиалгаа хянах, бараа хадгалах, хаягаа нэг удаа оруулаарай.
          </Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
            <Button title="Нэвтрэх" onPress={() => router.push("/login")} style={{ flex: 1 }} />
            <Button title="Бүртгүүлэх" variant="soft" onPress={() => router.push("/register")} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      {user ? (
        <Card padded={false} style={{ marginTop: 18, paddingVertical: 4 }}>
          <MenuItem icon={Package} label="Миний захиалга" hint={pending ? `${pending} төлбөр хүлээгдэж буй` : undefined} href="/orders" />
          <MenuItem icon={MapPin} label="Хүргэлтийн хаяг" href="/addresses" />
          <MenuItem icon={UserRound} label="Хувийн мэдээлэл, нууц үг" href="/profile" />
        </Card>
      ) : null}

      <Card padded={false} style={{ marginTop: 12, paddingVertical: 4 }}>
        <MenuItem icon={GitCompareArrows} label="Харьцуулах" hint={compareCount ? String(compareCount) : undefined} href="/compare" />
        <MenuItem icon={Info} label="Бидний тухай, холбоо барих" href="/info" />
      </Card>

      {user ? (
        <Pressable onPress={confirmLogout} accessibilityRole="button" style={({ pressed }) => [styles.logout, { borderColor: c.line, opacity: pressed ? 0.7 : 1 }]}>
          <LogOut size={18} color={c.sale} />
          <Txt tone="sale" style={{ fontWeight: "600" }}>
            Гарах
          </Txt>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  profile: { marginTop: 16, borderRadius: radius.xl, padding: 18, flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  guest: { marginTop: 16, borderRadius: radius.xl, padding: 20 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  itemIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  logout: { marginTop: 20, height: 50, borderRadius: radius.full, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
});
