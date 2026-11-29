import { DEFAULT_FOOTER } from "@volt/shared";
import * as Linking from "expo-linking";
import { Mail, MapPin, Phone } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogoMark } from "@/components/Logo";
import { PERK_ICONS } from "@/components/Perks";
import { SocialLinks } from "@/components/Social";
import { Card, Divider, Txt } from "@/components/ui";
import { useSiteSettings } from "@/features/account";
import { STORE_NAME } from "@/lib/config";
import { radius, useTheme } from "@/lib/theme";

/** Бидний тухай — вэбийн footer-ийн мэдээлэл (админ → Тохиргоо) */
export default function InfoScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useSiteSettings();
  const f = data?.footer ?? DEFAULT_FOOTER;
  const tel = f.phone.replace(/[^\d+]/g, "");

  return (
    <ScrollView style={{ backgroundColor: c.canvas }} contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 16 }}>
      <View style={{ backgroundColor: c.night, borderRadius: radius.xl, padding: 20 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <LogoMark size={36} />
          <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700", letterSpacing: -0.5 }}>{STORE_NAME}</Text>
        </View>
        {f.about ? <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 14.5, lineHeight: 21, marginTop: 12 }}>{f.about}</Text> : null}
      </View>

      {f.phone || f.email || f.address ? (
        <Card style={{ gap: 4 }}>
          {f.phone ? (
            <Pressable onPress={() => Linking.openURL(`tel:${tel}`)} accessibilityRole="link" style={{ paddingVertical: 6 }}>
              <Txt variant="caption" tone="muted">
                Лавлах утас
              </Txt>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Phone size={18} color={c.volt} />
                <Text style={{ color: c.ink, fontSize: 24, fontWeight: "700", letterSpacing: -0.5 }}>{f.phone}</Text>
              </View>
            </Pressable>
          ) : null}
          {f.email ? (
            <Pressable onPress={() => Linking.openURL(`mailto:${f.email}`)} accessibilityRole="link" style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <Mail size={18} color={c.muted} />
              <Txt>{f.email}</Txt>
            </Pressable>
          ) : null}
          {f.address ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <MapPin size={18} color={c.muted} />
              <Txt style={{ flex: 1 }}>{f.address}</Txt>
            </View>
          ) : null}
          {f.hours.length > 0 ? (
            <>
              <Divider style={{ marginVertical: 6 }} />
              {f.hours.map((h, i) => (
                <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}>
                  <Txt tone="muted">{h.label}</Txt>
                  <Txt style={{ fontWeight: "600", fontVariant: ["tabular-nums"] }}>{h.value}</Txt>
                </View>
              ))}
            </>
          ) : null}
        </Card>
      ) : null}

      {f.perks.length > 0 ? (
        <Card style={{ gap: 14 }}>
          {f.perks.map((p, i) => {
            const Icon = PERK_ICONS[p.icon];
            return (
              <View key={i} style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.voltSoft, alignItems: "center", justifyContent: "center" }}>
                  <Icon size={19} color={c.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: "600" }}>{p.title}</Txt>
                  {p.text ? (
                    <Txt variant="small" tone="muted">
                      {p.text}
                    </Txt>
                  ) : null}
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <Txt variant="label">Биднийг дагаарай</Txt>
        <SocialLinks socials={f.socials} />
      </View>

      <Txt variant="caption" tone="muted" style={{ textAlign: "center", marginTop: 8 }}>
        © {new Date().getFullYear()} {STORE_NAME}. {f.copyright}
      </Txt>
    </ScrollView>
  );
}
