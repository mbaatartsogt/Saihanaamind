import { Monitor, Moon, Sun } from "lucide-react";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/dropdown";
import { useThemeStore, type Theme } from "@/stores/theme";

const OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Цайвар", icon: Sun },
  { value: "dark", label: "Бараан", icon: Moon },
  { value: "system", label: "Системийн дагуу", icon: Monitor },
];

export function ThemeToggle() {
  const { theme, setTheme } = useThemeStore();

  return (
    <Dropdown>
      <DropdownTrigger
        className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-surface"
        aria-label="Харагдах горим солих"
      >
        <Sun className="size-[19px] dark:hidden" />
        <Moon className="hidden size-[19px] dark:block" />
      </DropdownTrigger>
      <DropdownContent className="min-w-48">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <DropdownItem key={value} onSelect={() => setTheme(value)} aria-checked={theme === value} role="menuitemradio">
            <Icon />
            <span className="flex-1">{label}</span>
            {theme === value && <span className="size-1.5 rounded-full bg-volt" aria-hidden />}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}
