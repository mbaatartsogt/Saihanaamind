import { Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { STORE_NAME } from "@/lib/config";
import { useTheme } from "@/lib/theme";

/** Вэбийн логотой ижил: кобальт дөрвөлжин + аянга */
export function LogoMark({ size = 28 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect width={32} height={32} rx={8} fill={c.volt} />
      <Path d="M18.5 5 9 18h6l-1.5 9L23 14h-6l1.5-9Z" fill={c.voltInk} />
    </Svg>
  );
}

export function Logo() {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }} accessibilityRole="header" accessibilityLabel={STORE_NAME}>
      <LogoMark />
      <Text style={{ color: c.ink, fontSize: 19, fontWeight: "700", letterSpacing: -0.6 }}>{STORE_NAME}</Text>
    </View>
  );
}
