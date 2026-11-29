import { focusManager, onlineManager, QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { installMongolianZodErrors } from "@volt/shared";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { toast, Toaster } from "@/components/Toast";
import { meKey } from "@/features/auth";
import { CartSync } from "@/features/cart";
import { ApiError, setSessionExpiredHandler } from "@/lib/api";
import { useTheme } from "@/lib/theme";

installMongolianZodErrors();
WebBrowser.maybeCompleteAuthSession();

// Апп дахин нээгдэхэд (foreground) өгөгдлийг шинэчилнэ
focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener("change", (s) => setFocused(s === "active"));
  return () => sub.remove();
});
onlineManager.setOnline(true);

function SessionWatcher() {
  const qc = useQueryClient();
  useEffect(() => {
    setSessionExpiredHandler(() => {
      qc.setQueryData(meKey, null);
      toast.info("Нэвтрэлтийн хугацаа дууссан. Дахин нэвтэрнэ үү.");
    });
  }, [qc]);
  return null;
}

export default function RootLayout() {
  const { c, isDark } = useTheme();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
          },
        },
      }),
  );

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      background: c.canvas,
      card: c.canvas,
      text: c.ink,
      border: c.line,
      primary: c.volt,
    },
  };

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navTheme}>
          <StatusBar style={isDark ? "light" : "dark"} />
          <SessionWatcher />
          <CartSync />
          <Stack
            screenOptions={{
              headerTintColor: c.ink,
              headerStyle: { backgroundColor: c.canvas },
              headerShadowVisible: false,
              headerTitleStyle: { fontWeight: "600", fontSize: 17 },
              headerBackButtonDisplayMode: "minimal",
              contentStyle: { backgroundColor: c.canvas },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="product/[slug]" options={{ title: "", headerTransparent: Platform.OS === "ios" }} />
            <Stack.Screen name="search" options={{ headerShown: false }} />
            <Stack.Screen name="compare" options={{ title: "Харьцуулах" }} />
            <Stack.Screen name="checkout" options={{ title: "Захиалга баталгаажуулах" }} />
            <Stack.Screen name="orders/index" options={{ title: "Миний захиалга" }} />
            <Stack.Screen name="orders/[orderNumber]" options={{ title: "Захиалга" }} />
            <Stack.Screen name="addresses/index" options={{ title: "Хүргэлтийн хаяг" }} />
            <Stack.Screen name="addresses/edit" options={{ title: "Хаяг", presentation: "modal" }} />
            <Stack.Screen name="profile" options={{ title: "Хувийн мэдээлэл" }} />
            <Stack.Screen name="info" options={{ title: "Бидний тухай" }} />
            <Stack.Screen name="review/[slug]" options={{ title: "Сэтгэгдэл бичих", presentation: "modal" }} />
            <Stack.Screen name="login" options={{ title: "", presentation: "modal" }} />
            <Stack.Screen name="register" options={{ title: "", presentation: "modal" }} />
            <Stack.Screen name="forgot-password" options={{ title: "", presentation: "modal" }} />
          </Stack>
          <Toaster />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
