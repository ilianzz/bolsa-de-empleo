"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ThemeProvider as NextThemesProvider, useTheme as useNextTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export type Theme = "light" | "dark";
export type NavigationMode = "topbar" | "sidebar";

interface NavigationContextType {
  navigationMode: NavigationMode;
  setNavigationMode: (mode: NavigationMode) => void;
}

interface ThemeContextType extends NavigationContextType {
  theme: Theme;
  toggleTheme: () => void;
  mounted: boolean;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

function NavigationProvider({ children }: { children: ReactNode }) {
  const [navigationMode, setNavigationModeState] = useState<NavigationMode>("sidebar");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("navigationMode") as NavigationMode | null;
    if (stored === "sidebar" || stored === "topbar") {
      setNavigationModeState(stored);
    }
    setHydrated(true);
  }, []);

  const setNavigationMode = useCallback((mode: NavigationMode) => {
    setNavigationModeState(mode);
    localStorage.setItem("navigationMode", mode);
  }, []);

  const value = useMemo(
    () => ({ navigationMode: hydrated ? navigationMode : "topbar", setNavigationMode }),
    [navigationMode, hydrated],
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

function ThemeBridge({ children }: { children: ReactNode }) {
  const nextTheme = useNextTheme();
  const navigation = useContext(NavigationContext);

  if (!navigation) {
    throw new Error("ThemeBridge must be used within NavigationProvider");
  }

  const resolved = (nextTheme.resolvedTheme ?? nextTheme.theme ?? "light") as Theme;
  const mounted = nextTheme.resolvedTheme !== undefined;

  const value = useMemo<ThemeContextType>(
    () => ({
      theme: mounted ? resolved : "light",
      mounted,
      toggleTheme: () => {
        const current = nextTheme.resolvedTheme ?? nextTheme.theme;
        nextTheme.setTheme(current === "dark" ? "light" : "dark");
      },
      navigationMode: navigation.navigationMode,
      setNavigationMode: navigation.setNavigationMode,
    }),
    [resolved, mounted, navigation.navigationMode, navigation.setNavigationMode, nextTheme],
  );

  return <ThemeContextBridge.Provider value={value}>{children}</ThemeContextBridge.Provider>;
}

const ThemeContextBridge = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="unip-theme"
      themes={["light", "dark"]}
      disableTransitionOnChange={false}
    >
      <NavigationProvider>
        <ThemeBridge>{children}</ThemeBridge>
      </NavigationProvider>
    </NextThemesProvider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContextBridge);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export function useThemePreferences() {
  return useTheme();
}

export function ThemeToggle() {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return <span className="inline-block h-9 w-9" aria-hidden />;
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-[var(--nav-hover-bg)] transition-colors"
      aria-label={theme === "light" ? "Activar modo oscuro" : "Activar modo claro"}
    >
      {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}

export function SettingsSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-[var(--nav-active-fg)]" : "bg-surface-strong"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}
