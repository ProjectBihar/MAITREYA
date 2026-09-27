"use client";
import {
  createContext, useCallback, useContext, useEffect,
  useMemo, useSyncExternalStore, type ReactNode,
} from "react";

type Theme = "light" | "dark";
interface ThemeContextValue { theme: Theme; toggleTheme: () => void; }
const ThemeContext = createContext<ThemeContextValue>({
  theme: "light", toggleTheme: () => undefined,
});
const STORAGE_KEY = "maitreya-theme";
const listeners = new Set<() => void>();
let cached: Theme | null = null;

function readStored(): Theme {
  if (typeof window === "undefined") return "light";
  if (cached) return cached;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    cached = stored === "dark" ? "dark" : "light";
  } catch { cached = "light"; }
  return cached;
}
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function getSnapshot(): Theme { return readStored(); }
function getServerSnapshot(): Theme { return "light"; }
function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => { applyTheme(theme); }, [theme]);
  const toggleTheme = useCallback(() => {
    const next: Theme = readStored() === "dark" ? "light" : "dark";
    cached = next;
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch {}
    applyTheme(next);
    listeners.forEach((listener) => listener());
  }, []);
  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme(): ThemeContextValue { return useContext(ThemeContext); }
