import { Tabs } from "expo-router/js-tabs";
import { Heart, House, LayoutGrid, ShoppingBag, UserRound } from "lucide-react-native";
import { Platform } from "react-native";
import { useCartCount } from "@/features/cart";
import { useTheme } from "@/lib/theme";

export default function TabLayout() {
  const { c } = useTheme();
  const cartCount = useCartCount();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.volt,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.canvas,
          borderTopColor: c.line,
          // Вэб дээр (компьютерт харахад) кирилл үсгийн доод хэсэг тайрагдахгүй
          ...(Platform.OS === "web" ? { height: 70, paddingTop: 6, paddingBottom: 8 } : null),
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "500", lineHeight: 16, paddingBottom: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Нүүр", tabBarIcon: ({ color }) => <House size={22} color={color} strokeWidth={1.8} /> }} />
      <Tabs.Screen
        name="categories"
        options={{ title: "Ангилал", tabBarIcon: ({ color }) => <LayoutGrid size={22} color={color} strokeWidth={1.8} /> }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Сагс",
          tabBarIcon: ({ color }) => <ShoppingBag size={22} color={color} strokeWidth={1.8} />,
          tabBarBadge: cartCount > 0 ? (cartCount > 99 ? "99+" : cartCount) : undefined,
          tabBarBadgeStyle: { backgroundColor: c.volt, color: c.voltInk, fontSize: 10.5 },
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{ title: "Хадгалсан", tabBarIcon: ({ color }) => <Heart size={22} color={color} strokeWidth={1.8} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: "Миний", tabBarIcon: ({ color }) => <UserRound size={22} color={color} strokeWidth={1.8} /> }}
      />
    </Tabs>
  );
}
