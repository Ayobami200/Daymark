"use client";

import * as React from "react";

export type DaymarkTheme = "ivory" | "dark" | "sand" | "slate";

export const THEME_OPTIONS: Array<{
  id: DaymarkTheme;
  name: string;
  description: string;
  swatch: string;
}> = [
  { id: "ivory", name: "Warm Ivory", description: "Calm neutral light", swatch: "#faf8f4" },
  { id: "dark", name: "Deep Woodland", description: "Restful dark mode", swatch: "#101512" },
  { id: "sand", name: "Soft Sand", description: "Warm paper tone", swatch: "#f5efe6" },
  { id: "slate", name: "Slate Mist", description: "Crisp cool light", swatch: "#f3f6f8" },
];

interface ThemeContextValue {
  theme: DaymarkTheme;
  setTheme: (theme: DaymarkTheme) => void;
  toggleDark: () => void;
}

const ThemeContext = React.createContext<ThemeContextValue | undefined>(undefined);
const STORAGE_KEY = "daymark_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<DaymarkTheme>("ivory");

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as DaymarkTheme | null;
    if (saved && THEME_OPTIONS.some((t) => t.id === saved)) {
      setThemeState(saved);
      document.documentElement.dataset.theme = saved;
    } else {
      document.documentElement.dataset.theme = "ivory";
    }
  }, []);

  const setTheme = React.useCallback((next: DaymarkTheme) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const toggleDark = React.useCallback(() => {
    setTheme(theme === "dark" ? "ivory" : "dark");
  }, [theme, setTheme]);

  const value = React.useMemo(
    () => ({ theme, setTheme, toggleDark }),
    [theme, setTheme, toggleDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
