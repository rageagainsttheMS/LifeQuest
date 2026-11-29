import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { useColorScheme } from "react-native";
import type { ThemePreference } from "@/domain/settings";
import { themes } from "./tokens";
import type { Theme } from "./tokens";

const ThemeContext = createContext<Theme | null>(null);

type Props = {
  /** From the settings table. Until settings have loaded, follow the system. */
  preference?: ThemePreference;
  children: ReactNode;
};

export function ThemeProvider({ preference = "system", children }: Props) {
  const systemScheme = useColorScheme();
  const theme = useMemo(() => {
    const scheme = preference === "system" ? (systemScheme ?? "light") : preference;
    return themes[scheme === "dark" ? "dark" : "light"];
  }, [preference, systemScheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme must be used inside ThemeProvider");
  return theme;
}
