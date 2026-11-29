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
  Usb,
  Video,
  Zap,
  Smartphone,
  Tablet,
  Watch,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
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

export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && CATEGORY_ICONS[name]) || Package;
  return <Icon className={className} strokeWidth={1.6} aria-hidden />;
}
