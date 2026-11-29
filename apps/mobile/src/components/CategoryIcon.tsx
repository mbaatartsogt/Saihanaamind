import {
  BatteryCharging,
  Gamepad,
  Gamepad2,
  Glasses,
  Headphones,
  Laptop,
  Mouse,
  Package,
  Plug,
  PlugZap,
  Presentation,
  Smartphone,
  Tablet,
  Usb,
  Video,
  Watch,
  Zap,
  type LucideIcon,
} from "lucide-react-native";

/** Вэбийн CategoryIcon-той ижил нэрс (админ ангилалд icon нэр сонгоно) */
const ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  laptop: Laptop,
  tablet: Tablet,
  headphones: Headphones,
  watch: Watch,
  "gamepad-2": Gamepad2,
  gamepad: Gamepad,
  glasses: Glasses,
  plug: Plug,
  "plug-zap": PlugZap,
  "battery-charging": BatteryCharging,
  mouse: Mouse,
  zap: Zap,
  usb: Usb,
  video: Video,
  presentation: Presentation,
};

export function CategoryIcon({ name, size = 24, color }: { name: string | null; size?: number; color: string }) {
  const Icon = (name && ICONS[name]) || Package;
  return <Icon size={size} color={color} strokeWidth={1.7} />;
}
