import { SOCIAL_KEYS, SOCIAL_LABELS, type FooterSettings, type SocialKey } from "@volt/shared";
import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { radius, useTheme } from "@/lib/theme";

/** Сошиал сүлжээний дүрс (вэбийн SocialLinks-тэй ижил path) */
const SOCIAL_ICONS: Record<SocialKey, ReactNode> = {
  facebook: <Path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v1.9H8v3.2h2.6V21H14v-9.3h2.6l.4-3.2Z" />,
  instagram: (
    <Path
      fillRule="evenodd"
      d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"
    />
  ),
  youtube: (
    <Path
      fillRule="evenodd"
      d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z"
    />
  ),
  tiktok: <Path d="M16.6 2h-3.3v13.4a2.9 2.9 0 1 1-2.1-2.8V9.2a6.2 6.2 0 1 0 5.4 6.2V8.7a7.6 7.6 0 0 0 4.4 1.4V6.8a4.4 4.4 0 0 1-4.4-4.4V2Z" />,
  x: <Path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />,
  threads: (
    <Path d="M16.9 11.2c-.1 0-.2-.1-.3-.1-.2-3-1.8-4.7-4.6-4.7-1.7 0-3.1.7-3.9 2l1.6 1c.6-.9 1.5-1.1 2.3-1.1 1 0 1.7.3 2.1.8.3.4.5.9.6 1.6-.8-.1-1.7-.2-2.7-.1-2.7.2-4.4 1.7-4.3 3.9.1 1.1.6 2 1.5 2.6.8.5 1.8.8 2.8.7 1.4-.1 2.5-.6 3.2-1.6.6-.8.9-1.7 1-2.9.7.4 1.2.9 1.4 1.6.5 1.1.5 2.9-1 4.4-1.3 1.3-2.9 1.9-5.3 1.9-2.6 0-4.6-.9-5.9-2.5-1.2-1.5-1.8-3.7-1.9-6.5.1-2.8.7-5 1.9-6.5 1.3-1.6 3.3-2.5 5.9-2.5 2.7 0 4.7.9 6 2.5.7.8 1.2 1.8 1.5 3l1.9-.5c-.4-1.5-1-2.7-1.9-3.8C17.4 2.2 14.9 1.1 11.8 1h-.1C8.6 1.1 6.2 2.2 4.6 4.2 3.2 6 2.4 8.5 2.4 11.6v.1c0 3.1.8 5.6 2.2 7.4 1.6 2 4 3.1 7.1 3.1h.1c2.8 0 4.7-.8 6.3-2.3 2.1-2.1 2-4.7 1.3-6.3-.5-1.2-1.4-2.1-2.5-2.4Zm-4.8 4.5c-1.2.1-2.4-.5-2.5-1.5 0-.8.6-1.7 2.4-1.8h.6c.6 0 1.2.1 1.8.2-.2 2.6-1.4 3-2.3 3.1Z" />
  ),
};

export function SocialIcon({ name, size = 18, color }: { name: SocialKey; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      {SOCIAL_ICONS[name]}
    </Svg>
  );
}

/** Бөглөсөн сошиал хаягуудыг нэртэй товчоор */
export function SocialLinks({ socials }: { socials: FooterSettings["socials"] }) {
  const { c } = useTheme();
  const keys = SOCIAL_KEYS.filter((k) => socials[k]);
  if (keys.length === 0) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {keys.map((k) => (
        <Pressable
          key={k}
          onPress={() => WebBrowser.openBrowserAsync(socials[k]).catch(() => undefined)}
          accessibilityRole="link"
          accessibilityLabel={SOCIAL_LABELS[k]}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            height: 40,
            paddingLeft: 12,
            paddingRight: 16,
            borderRadius: radius.full,
            backgroundColor: c.surface,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <SocialIcon name={k} size={16} color={c.ink} />
          <Text style={{ color: c.ink, fontSize: 13.5, fontWeight: "500" }}>{SOCIAL_LABELS[k]}</Text>
        </Pressable>
      ))}
    </View>
  );
}
