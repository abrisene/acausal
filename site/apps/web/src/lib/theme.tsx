/**
 * Theme system for the material language design tokens.
 *
 * Themes are defined as CSS classes in src/styles/themes.css.
 * This module provides React context, a hook, and persistence.
 *
 * Architecture:
 *   - The UI package (globals.css) defines token SLOTS with default values.
 *   - The app (themes.css) defines theme CLASSES that override those values.
 *   - This module manages which class is applied to <html>.
 *   - The theme class is applied alongside "dark" (always dark mode).
 *
 * Usage:
 *   // In __root.tsx shellComponent:
 *   const theme = useThemeFromCookie()
 *   <html class={`dark ${theme}`}>
 *
 *   // In any component:
 *   const { theme, setTheme, themes } = useTheme()
 */

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react"

// ─── Theme definitions ──────────────────────────────────────────────────────

export const THEMES = [
  {
    className: "theme-amber",
    label: "Amber",
    description: "Precision instrument in a dark room",
    signal: "#d4a853",
    void: "#0d0b0f",
  },
  {
    className: "theme-copper",
    label: "Copper",
    description: "Oxidized metal under workshop light",
    signal: "#c67a4b",
    void: "#0f0b0d",
  },
  {
    className: "theme-midnight",
    label: "Midnight",
    description: "Cool instrument panel, silver text",
    signal: "#5ba8c4",
    void: "#0a0d12",
  },
  {
    className: "theme-rose-gold",
    label: "Rose Gold",
    description: "Luxury register, soft metallic pink",
    signal: "#c4887a",
    void: "#0e0b10",
  },
  {
    className: "theme-jade",
    label: "Jade",
    description: "Organic signal in inorganic surfaces",
    signal: "#53b88a",
    void: "#0b0c10",
  },
  {
    className: "theme-bone",
    label: "Bone",
    description: "Aged paper, museum lighting, quiet",
    signal: "#a89878",
    void: "#0f0d0b",
  },
  {
    className: "theme-ultraviolet",
    label: "Ultraviolet",
    description: "Purple corridor turned up loud",
    signal: "#d4aa48",
    void: "#0e0a12",
  },
] as const

export type ThemeDef = (typeof THEMES)[number]
export type ThemeClassName = ThemeDef["className"]

export const DEFAULT_THEME: ThemeClassName = "theme-midnight"

// ─── Persistence ────────────────────────────────────────────────────────────

const STORAGE_KEY = "theme"

function getStoredTheme(): ThemeClassName {
  if (typeof window === "undefined") return DEFAULT_THEME
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && THEMES.some((t) => t.className === stored)) {
      return stored as ThemeClassName
    }
  } catch {
    // SSR or localStorage unavailable
  }
  return DEFAULT_THEME
}

function setStoredTheme(theme: ThemeClassName): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // localStorage unavailable
  }
}

// ─── External store (for useSyncExternalStore) ──────────────────────────────
// This lets the theme update immediately across all consumers without
// re-rendering the entire tree via context. The context provides the API;
// the store provides the reactivity.

let currentTheme: ThemeClassName = DEFAULT_THEME
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): ThemeClassName {
  return currentTheme
}

function getServerSnapshot(): ThemeClassName {
  return DEFAULT_THEME
}

function applyTheme(next: ThemeClassName): void {
  if (next === currentTheme) return
  const prev = currentTheme
  currentTheme = next

  // Swap class on <html>
  if (typeof document !== "undefined") {
    document.documentElement.classList.remove(prev)
    document.documentElement.classList.add(next)
  }

  setStoredTheme(next)
  listeners.forEach((fn) => fn())
}

/** Call once on client mount to sync stored theme → DOM */
export function initTheme(): void {
  currentTheme = getStoredTheme()
  if (typeof document !== "undefined") {
    // Suppress transition on initial theme load
    document.documentElement.classList.add("no-transition")
    // Remove any stale theme class
    THEMES.forEach((t) => document.documentElement.classList.remove(t.className))
    document.documentElement.classList.add(currentTheme)
    // Re-enable transitions after one frame
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("no-transition")
    })
  }
}

// ─── Context ────────────────────────────────────────────────────────────────

interface ThemeContextValue {
  setTheme: (theme: ThemeClassName) => void
  themes: typeof THEMES
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

// ─── Provider ───────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: ReactNode }) {
  const value: ThemeContextValue = {
    setTheme: applyTheme,
    themes: THEMES,
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error("useTheme must be used within <ThemeProvider>")
  }

  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setTheme = useCallback(
    (next: ThemeClassName) => ctx.setTheme(next),
    [ctx],
  )

  const currentDef = THEMES.find((t) => t.className === theme) ?? THEMES[0]

  return {
    /** Current theme CSS class name */
    theme,
    /** Current theme definition with label, description, preview colors */
    current: currentDef,
    /** Set the active theme. Persists to localStorage and updates DOM immediately. */
    setTheme,
    /** All available theme definitions */
    themes: ctx.themes,
  } as const
}

// ─── Cycle (for keyboard shortcut) ──────────────────────────────────────────

export function cycleTheme(): void {
  const idx = THEMES.findIndex((t) => t.className === currentTheme)
  const next = THEMES[(idx + 1) % THEMES.length]
  applyTheme(next.className)
}

// ─── Keyboard shortcut hook ─────────────────────────────────────────────────

/** Register Cmd+Shift+T (Mac) / Ctrl+Shift+T (Win) to cycle themes */
export function useThemeShortcut(): void {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "T" && e.shiftKey && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        cycleTheme()
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])
}

// ─── Utility: get the theme class for SSR ───────────────────────────────────
// On SSR we always render the default. The client init corrects it immediately.
// The flash is invisible because the default theme matches globals.css values.

export function getSSRThemeClass(): string {
  return DEFAULT_THEME
}
