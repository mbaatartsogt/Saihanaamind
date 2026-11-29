import { router, Stack } from "expo-router";
import { Compass } from "lucide-react-native";
import { View } from "react-native";
import { EmptyState } from "@/components/ui";
import { useTheme } from "@/lib/theme";

export default function NotFoundScreen() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.canvas, justifyContent: "center" }}>
      <Stack.Screen options={{ title: "Олдсонгүй" }} />
      <EmptyState icon={Compass} title="Хуудас олдсонгүй" text="Холбоос буруу эсвэл хуудас устсан байна." action="Нүүр хуудас" onAction={() => router.replace("/")} />
    </View>
  );
}
