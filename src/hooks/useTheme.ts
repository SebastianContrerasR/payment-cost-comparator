import { useCallback, useEffect, useState } from "react";

export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export type EffectiveTheme = "light" | "dark";

const STORAGE_KEY = "payment-cost-comparator.theme";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

export const DEFAULT_THEME_MODE: ThemeMode = "dark";

export function isThemeMode(value: unknown): value is ThemeMode {
  return (
    typeof value === "string" &&
    (THEME_MODES as readonly string[]).includes(value)
  );
}

export function resolveEffectiveTheme(
  mode: ThemeMode,
  prefersDark: boolean,
): EffectiveTheme {
  if (mode === "system") {
    return prefersDark ? "dark" : "light";
  }
  return mode;
}

export function readStoredThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_MODE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isThemeMode(raw) ? raw : DEFAULT_THEME_MODE;
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(SYSTEM_DARK_QUERY).matches
  );
}

function applyTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }
  const effective = resolveEffectiveTheme(mode, systemPrefersDark());
  document.documentElement.dataset.theme = effective;
  document.documentElement.style.colorScheme = effective;
}

export function useTheme(): {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
} {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(readStoredThemeMode);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, themeMode);
    } catch {
      return;
    }
  }, [themeMode]);

  useEffect(() => {
    applyTheme(themeMode);
    if (themeMode !== "system") {
      return;
    }
    if (typeof window.matchMedia !== "function") {
      return;
    }
    const media = window.matchMedia(SYSTEM_DARK_QUERY);
    const handleChange = () => applyTheme("system");
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [themeMode]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  return { themeMode, setThemeMode };
}
