import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/lib/theme";
import { LogoMark } from "./Logo";
import { Txt } from "./ui";

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.canvas }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <LogoMark size={44} />
        <Txt variant="display" style={{ marginTop: 18 }} accessibilityRole="header">
          {title}
        </Txt>
        {subtitle ? (
          <Txt tone="muted" style={{ marginTop: 6 }}>
            {subtitle}
          </Txt>
        ) : null}
        <View style={{ marginTop: 26, gap: 16 }}>{children}</View>
        {footer ? <View style={{ marginTop: 24, alignItems: "center" }}>{footer}</View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
