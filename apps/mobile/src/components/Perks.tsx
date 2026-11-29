import { DEFAULT_FOOTER, type PerkIcon } from "@volt/shared";
import { router } from "expo-router";
import {
  BadgeCheck,
  ChevronRight,
  Gift,
  Headset,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSiteSettings } from "@/features/account";
import { radius, useTheme } from "@/lib/theme";
import { Txt } from "./ui";

export const PERK_ICONS: Record<PerkIcon, LucideIcon> = {
  shield: ShieldCheck,
  truck: Truck,
  wallet: Wallet,
  refresh: RotateCcw,
  headset: Headset,
  gift: Gift,
  store: Store,
  badge: BadgeCheck,
};

/** Давуу талууд (админ → Тохиргоо) + "Бидний тухай" холбоос */
export function Perks() {
  const { c } = useTheme();
  const { data } = useSiteSettings();
  const footer = data?.footer ?? DEFAULT_FOOTER;
  return (
    <View style={{ marginTop: 32, marginHorizontal: 20, gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {footer.perks.map((p, i) => {
          const Icon = PERK_ICONS[p.icon] ?? ShieldCheck;
          return (
            <View key={i} style={{ width: "48%", flexGrow: 1, backgroundColor: c.surface, borderRadius: radius.lg, padding: 14, gap: 8 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.voltSoft, alignItems: "center", justifyContent: "center" }}>
                <Icon size={20} color={c.ink} strokeWidth={1.8} />
              </View>
              <Txt style={{ fontWeight: "600", fontSize: 14 }}>{p.title}</Txt>
              {p.text ? (
                <Txt variant="caption" tone="muted">
                  {p.text}
                </Txt>
              ) : null}
            </View>
          );
        })}
      </View>
      <Pressable
        onPress={() => router.push("/info")}
        accessibilityRole="link"
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: c.night,
          borderRadius: radius.lg,
          padding: 16,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View>
          <Txt style={{ color: "#fff", fontWeight: "600" }}>Холбоо барих, цагийн хуваарь</Txt>
          {footer.phone ? <Txt style={{ color: "rgba(255,255,255,0.6)", marginTop: 2 }}>Лавлах утас {footer.phone}</Txt> : null}
        </View>
        <ChevronRight size={20} color="#fff" />
      </Pressable>
    </View>
  );
}
