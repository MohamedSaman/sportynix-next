"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeContextType {
  isDark: boolean;
  themeMode: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const THEME_STORAGE_KEY = "sportynix_theme_mode";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>("dark");
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved theme on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (
        savedTheme &&
        ["light", "dark", "system"].includes(savedTheme)
      ) {
        setThemeModeState(savedTheme as ThemeMode);
      }
    } catch {
      console.error("Failed to load theme preference");
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Listen for system preference changes
  useEffect(() => {
    if (themeMode !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      // Force re-render when system preference changes
      setThemeModeState("system");
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [themeMode]);

  const isDark =
    themeMode === "system" ? getSystemPrefersDark() : themeMode === "dark";

  // Apply theme to HTML element
  useEffect(() => {
    if (!isLoaded) return;
    document.documentElement.setAttribute(
      "data-theme",
      isDark ? "dark" : "light"
    );
  }, [isDark, isLoaded]);

  const toggleTheme = useCallback(() => {
    const newMode: ThemeMode = isDark ? "light" : "dark";
    setThemeModeState(newMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, newMode);
    } catch {
      console.error("Failed to save theme preference");
    }
  }, [isDark]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      console.error("Failed to save theme preference");
    }
  }, []);

  // Don't render until theme loaded (prevents flash)
  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{ isDark, themeMode, toggleTheme, setThemeMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export default ThemeContext;
