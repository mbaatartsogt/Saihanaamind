import { createContext, createElement, useContext, type ReactNode } from "react";
import { useColorScheme } from "react-native";

/** Вэбийн өнгөний систем (globals.css)-тэй ижил */
const light = {
  canvas: "#ffffff",
  surface: "#f3f4f7",
  surface2: "#e9ebf0",
  ink: "#15171c",
  muted: "#5d6270",
  line: "#e1e3e9",
  volt: "#2b50ec",
  voltInk: "#ffffff",
  voltSoft: "#e8edfe",
  sale: "#d92d3a",
  saleSoft: "#fdecee",
  success: "#12805c",
  successSoft: "#e6f4ee",
  warning: "#b25e09",
  warningSoft: "#fdf2e3",
  night: "#0b0d12",
  overlay: "rgba(10,12,16,0.5)",
};

const dark: typeof light = {
  canvas: "#0e0f13",
  surface: "#17191f",
  surface2: "#21242c",
  ink: "#f1f2f5",
  muted: "#9a9fac",
  line: "#2a2d36",
  volt: "#6382ff",
  voltInk: "#0e0f13",
  voltSoft: "#1c2448",
  sale: "#ff5a64",
  saleSoft: "#3a1a1e",
  success: "#3cc48f",
  successSoft: "#14302a",
  warning: "#f0a34a",
  warningSoft: "#33240f",
  night: "#0b0d12",
  overlay: "rgba(0,0,0,0.6)",
};

export type Colors = typeof light;

/** Хэсгийг тухайн өнгөний горимд албадах (вэбийн `.dark` class шиг) */
const SchemeOverride = createContext<"light" | "dark" | null>(null);

export function ThemeScope({ scheme, children }: { scheme: "light" | "dark"; children: ReactNode }) {
  return createElement(SchemeOverride.Provider, { value: scheme }, children);
}

export function useTheme() {
  const system = useColorScheme();
  const forced = useContext(SchemeOverride);
  const isDark = (forced ?? system) === "dark";
  return { c: isDark ? dark : light, isDark };
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, full: 999 } as const;
export const space = (n: number) => n * 4;

/** Текстийн хэмжээ — вэбийн type scale */
export const font = {
  xs: 12,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 30,
  hero: 36,
} as const;
