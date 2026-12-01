/**
 * Theme system for the material language design tokens.
 *
 * THREE orthogonal axes:
 *   1. SCHEME — the color palette (amber, copper, …, plus the palettes
 *      born inside voices: contour, riso, …). A `theme-*` CSS class on
 *      <html>. Persisted under the "theme" key.
 *   2. VOICE  — everything that isn't color: typefaces, radius, texture
 *      physics, geometry, flavor rules, and voice-material overrides
 *      (Strip Bay's manila cards, Riso's ink borders). A `voice-*` CSS
 *      class on <html>, or NONE for the default instrument. Persisted
 *      under the "voice" key.
 *   3. MODE   — light | dark | system. A `.light` OR `.dark` marker class
 *      on <html>. Persisted under "theme-mode". "system" follows the OS
 *      `prefers-color-scheme` live.
 *
 * They combine freely: `<html class="theme-midnight voice-riso dark">` is
 * the submarine palette wearing the overprint zine's type and texture.
 * Pairing `theme-x` with its sibling `voice-x` reproduces the intended
 * full voice; either axis alone is coherent on its own.
 *
 * Architecture:
 *   - The UI package (globals.css) defines token SLOTS with default values
 *     and the `dark` custom variant (`&:is(.dark *)`).
 *   - themes.css (beside globals.css) defines scheme classes (dark + `.light`
 *     inversions) and voice classes (structure + texture + flavor).
 *   - This module manages which classes are applied to <html>.
 *
 * Both apps of this repo (the website and the starter) and every scaffolded
 * project import it from here, with themes.css and fonts.css beside it.
 *
 * No-flash: a blocking inline script in __root.tsx sets the correct classes
 * pre-paint from localStorage + matchMedia. This module re-syncs on mount
 * and subscribes to OS changes when mode is "system".
 *
 * Usage:
 *   const { theme, setTheme, voice, setVoice, mode, setMode, resolvedMode } = useTheme()
 */

import {
  createContext,
  createElement,
  useContext,
  useCallback,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useHotkey } from "@tanstack/react-hotkeys";

// ─── Theme definitions ──────────────────────────────────────────────────────
// `void` = the dark-mode background chip; `paper` = the light-mode background
// chip; `signal` = the envelope's identity accent (shown in both modes). These
// three drive the theme-picker swatches; they are display data, not chrome.

export interface ThemeDef {
  className: string
  label: string
  description: string
  signal: string
  void: string
  paper: string
}

export const THEMES: readonly ThemeDef[] = [
  {
    className: "theme-amber",
    label: "Amber",
    description: "Precision instrument in a dark room",
    signal: "#d4a853",
    void: "#0d0b0f",
    paper: "#f0e9db",
  },
  {
    className: "theme-copper",
    label: "Copper",
    description: "Oxidized metal under workshop light",
    signal: "#c67a4b",
    void: "#0f0b0d",
    paper: "#f1e8e1",
  },
  {
    className: "theme-midnight",
    label: "Midnight",
    description: "Cool instrument panel, silver text",
    signal: "#5ba8c4",
    void: "#0a0d12",
    paper: "#e7ecf2",
  },
  {
    className: "theme-rose-gold",
    label: "Rose Gold",
    description: "Luxury register, soft metallic pink",
    signal: "#c4887a",
    void: "#0e0b10",
    paper: "#f3e9ec",
  },
  {
    className: "theme-jade",
    label: "Jade",
    description: "Organic signal in inorganic surfaces",
    signal: "#53b88a",
    void: "#0b0c10",
    paper: "#e8efe9",
  },
  {
    className: "theme-bone",
    label: "Bone",
    description: "Aged paper, museum lighting, quiet",
    signal: "#a89878",
    void: "#0f0d0b",
    paper: "#f1ede3",
  },
  {
    className: "theme-ultraviolet",
    label: "Ultraviolet",
    description: "Purple corridor turned up loud",
    signal: "#d4aa48",
    void: "#0e0a12",
    paper: "#ece7f3",
  },
  // ── Voices (mockups — full-register themes, not just temperature) ──
  {
    className: "theme-contour",
    label: "Contour",
    description: "Survey quad — serif map, terrain surfaces",
    signal: "#a83c32",
    void: "#171310",
    paper: "#f3edda",
  },
  {
    className: "theme-riso",
    label: "Riso",
    description: "Two-drum overprint — state as registration",
    signal: "#ff48b0",
    void: "#1b1713",
    paper: "#f6f1e7",
  },
  {
    className: "theme-strip-bay",
    label: "Strip Bay",
    description: "Flight strips racked in brushed metal",
    signal: "#ffb54d",
    void: "#14171b",
    paper: "#d9dcd3",
  },
  {
    className: "theme-draft",
    label: "Draft",
    description: "Weaving notation, natural dyes, warp grain",
    signal: "#2b4570",
    void: "#121a2c",
    paper: "#f1ebdb",
  },
  {
    className: "theme-temper",
    label: "Temper",
    description: "Heat-treated steel — chamfered, stamped",
    signal: "#f2eee2",
    void: "#0f1113",
    paper: "#d6d9dc",
  },
  {
    className: "theme-perimeter",
    label: "Perimeter",
    description: "Sensor-grid dossier — white caps, one amber",
    signal: "#e8963c",
    void: "#0a0b0d",
    paper: "#eceef0",
  },
];

export type ThemeClassName = ThemeDef["className"];

export const DEFAULT_THEME: ThemeClassName = "theme-amber";

// ─── Voice definitions ──────────────────────────────────────────────────────
// A voice is everything a full theme is MINUS its colors: typefaces, radius,
// texture, geometry, flavor rules, and material overrides. `schemeClassName`
// points at the palette the voice was born with — used for picker swatches
// and as the "intended pair" hint. Selecting a voice never changes the
// scheme; the axes are independent by design.

export interface VoiceDef {
  className: string
  label: string
  description: string
  /** The scheme this voice pairs with natively (swatch + hint, not enforced). */
  schemeClassName: ThemeClassName
}

export const VOICES: readonly VoiceDef[] = [
  {
    className: "voice-contour",
    label: "Contour",
    description: "Serif map type, organic radius, linen weave",
    schemeClassName: "theme-contour",
  },
  {
    className: "voice-riso",
    label: "Riso",
    description: "Black grotesk + typewriter, dither, ink rules",
    schemeClassName: "theme-riso",
  },
  {
    className: "voice-strip-bay",
    label: "Strip Bay",
    description: "Condensed caps, manila strips, brushed metal",
    schemeClassName: "theme-strip-bay",
  },
  {
    className: "voice-draft",
    label: "Draft",
    description: "Spectral small caps, warp-stripe cloth grain",
    schemeClassName: "theme-draft",
  },
  {
    className: "voice-temper",
    label: "Temper",
    description: "Stamped squared caps, chamfered corners",
    schemeClassName: "theme-temper",
  },
  {
    className: "voice-perimeter",
    label: "Perimeter",
    description: "Archivo caps, corner brackets, sensor dot grid",
    schemeClassName: "theme-perimeter",
  },
];

export type VoiceClassName = VoiceDef["className"];

/** No voice class = the default instrument (scheme colors only). */
const VOICE_CLASSNAMES = VOICES.map((v) => v.className) as readonly string[];

/** theme-x ↔ voice-x sibling lookup (migration + pairing hints). */
function siblingVoiceClass(scheme: ThemeClassName): VoiceClassName | null {
  const candidate = scheme.replace(/^theme-/, "voice-");
  return VOICE_CLASSNAMES.includes(candidate) ? candidate : null;
}

// ─── Mode (light / dark / system) ───────────────────────────────────────────

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedMode = "light" | "dark";

export const DEFAULT_MODE: ThemeMode = "system";
/** SSR renders the dark default; the inline no-flash script upgrades pre-paint. */
export const DEFAULT_RESOLVED_MODE: ResolvedMode = "dark";

const THEME_CLASSNAMES = THEMES.map((t) => t.className) as readonly string[];

// ─── Persistence ────────────────────────────────────────────────────────────

const STORAGE_KEY = "theme";
const MODE_STORAGE_KEY = "theme-mode";
const VOICE_STORAGE_KEY = "voice";

function getStoredTheme(): ThemeClassName {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && THEME_CLASSNAMES.includes(stored)) {
      return stored as ThemeClassName;
    }
  } catch {
    // SSR or localStorage unavailable
  }
  return DEFAULT_THEME;
}

function setStoredTheme(theme: ThemeClassName): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // localStorage unavailable
  }
}

function getStoredMode(): ThemeMode {
  if (typeof window === "undefined") return DEFAULT_MODE;
  try {
    const stored = localStorage.getItem(MODE_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // SSR or localStorage unavailable
  }
  return DEFAULT_MODE;
}

function setStoredMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // localStorage unavailable
  }
}

/** Stored voice class, or null for the default instrument. An explicit
 *  "none" sentinel means the user CLEARED the voice — distinct from the key
 *  being absent (never set), which is what allows sibling migration. */
function getStoredVoice(): VoiceClassName | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(VOICE_STORAGE_KEY);
    if (stored && stored !== "none" && VOICE_CLASSNAMES.includes(stored)) {
      return stored;
    }
  } catch {
    // SSR or localStorage unavailable
  }
  return null;
}

function setStoredVoice(voice: VoiceClassName | null): void {
  try {
    localStorage.setItem(VOICE_STORAGE_KEY, voice ?? "none");
  } catch {
    // localStorage unavailable
  }
}

// ─── Theme store (for useSyncExternalStore) ─────────────────────────────────
// This lets the theme update immediately across all consumers without
// re-rendering the entire tree via context. The context provides the API;
// the store provides the reactivity.

let currentTheme: ThemeClassName = DEFAULT_THEME;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ThemeClassName {
  return currentTheme;
}

function getServerSnapshot(): ThemeClassName {
  return DEFAULT_THEME;
}

function applyTheme(next: ThemeClassName): void {
  if (next === currentTheme) return;
  const prev = currentTheme;
  currentTheme = next;

  // Swap the envelope class on <html>
  if (typeof document !== "undefined") {
    document.documentElement.classList.remove(prev);
    document.documentElement.classList.add(next);
  }

  setStoredTheme(next);
  listeners.forEach((fn) => fn());
}

// ─── Voice store ────────────────────────────────────────────────────────────

let currentVoice: VoiceClassName | null = null;
const voiceListeners = new Set<() => void>();

function subscribeVoice(listener: () => void): () => void {
  voiceListeners.add(listener);
  return () => voiceListeners.delete(listener);
}

function getVoiceSnapshot(): VoiceClassName | null {
  return currentVoice;
}

function getVoiceServerSnapshot(): VoiceClassName | null {
  return null;
}

function applyVoice(next: VoiceClassName | null): void {
  if (next === currentVoice) return;
  currentVoice = next;

  if (typeof document !== "undefined") {
    const el = document.documentElement;
    VOICE_CLASSNAMES.forEach((c) => el.classList.remove(c));
    if (next) el.classList.add(next);
  }

  setStoredVoice(next);
  voiceListeners.forEach((fn) => fn());
}

// ─── Mode store ──────────────────────────────────────────────────────────────
// A second, independent store for the light/dark/system axis. Snapshot is a
// cached object so useSyncExternalStore sees a stable reference between changes
// (rebuilding it on every getSnapshot would loop).

interface ModeSnapshot {
  mode: ThemeMode
  resolvedMode: ResolvedMode
}

let currentMode: ThemeMode = DEFAULT_MODE;
let currentResolved: ResolvedMode = DEFAULT_RESOLVED_MODE;
let modeSnapshot: ModeSnapshot = { mode: currentMode, resolvedMode: currentResolved };
const SERVER_MODE_SNAPSHOT: ModeSnapshot = {
  mode: DEFAULT_MODE,
  resolvedMode: DEFAULT_RESOLVED_MODE,
};
const modeListeners = new Set<() => void>();

function subscribeMode(listener: () => void): () => void {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
}

function getModeSnapshot(): ModeSnapshot {
  return modeSnapshot;
}

function getModeServerSnapshot(): ModeSnapshot {
  return SERVER_MODE_SNAPSHOT;
}

function systemPrefersLight(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

function computeResolved(mode: ThemeMode): ResolvedMode {
  if (mode === "system") return systemPrefersLight() ? "light" : "dark";
  return mode;
}

/** Toggle the .light / .dark marker classes on <html> to match `resolved`. */
function applyResolvedClass(resolved: ResolvedMode): void {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (resolved === "light") {
    el.classList.add("light");
    el.classList.remove("dark");
  } else {
    el.classList.add("dark");
    el.classList.remove("light");
  }
}

// ─── System-preference subscription (legitimate external store) ──────────────
// Only active while mode === "system". Following the OS live is an external
// event source, so an addEventListener/cleanup pair is the correct tool here
// (not derived state).

let mql: MediaQueryList | null = null;
let mqlHandler: (() => void) | null = null;

function syncSystemListener(): void {
  if (typeof window === "undefined" || !window.matchMedia) return;
  if (currentMode === "system") {
    if (!mql) {
      mql = window.matchMedia("(prefers-color-scheme: light)");
      mqlHandler = () => {
        currentResolved = computeResolved("system");
        modeSnapshot = { mode: currentMode, resolvedMode: currentResolved };
        applyResolvedClass(currentResolved);
        modeListeners.forEach((fn) => fn());
      };
      mql.addEventListener("change", mqlHandler);
    }
  } else if (mql && mqlHandler) {
    mql.removeEventListener("change", mqlHandler);
    mql = null;
    mqlHandler = null;
  }
}

function applyMode(next: ThemeMode, persist: boolean): void {
  currentMode = next;
  currentResolved = computeResolved(next);
  modeSnapshot = { mode: currentMode, resolvedMode: currentResolved };
  applyResolvedClass(currentResolved);
  if (persist) setStoredMode(next);
  syncSystemListener();
  modeListeners.forEach((fn) => fn());
}

/** Call once on client mount to sync stored theme + mode → DOM. */
export function initTheme(): void {
  if (typeof document === "undefined") return;

  const el = document.documentElement;
  // Suppress the color transition on the first frame.
  el.classList.add("no-transition");

  // Envelope: clear any stale theme class, apply the stored one.
  currentTheme = getStoredTheme();
  THEME_CLASSNAMES.forEach((c) => el.classList.remove(c));
  el.classList.add(currentTheme);
  listeners.forEach((fn) => fn());

  // Voice: apply the stored one. Migration: a stored scheme with a sibling
  // voice and NO stored voice choice at all (key absent — the fused-axis
  // era) reconstructs the pair. An explicit "none" sentinel means the user
  // cleared the voice deliberately; that choice is respected.
  const storedVoice = getStoredVoice();
  let voiceKeyExists = false;
  try {
    voiceKeyExists = localStorage.getItem(VOICE_STORAGE_KEY) !== null;
  } catch {
    // unavailable — treat as absent
  }
  const migrated = storedVoice ?? (voiceKeyExists ? null : siblingVoiceClass(currentTheme));
  applyVoice(migrated);
  if (!voiceKeyExists && migrated) setStoredVoice(migrated);

  // Mode: apply stored mode + resolved light/dark class, attach system listener.
  // The inline no-flash script already set matching classes pre-paint, so this
  // re-sync causes no visible change — it just aligns the store + subscription.
  // Mode is the user's axis alone: selecting a scheme or voice never touches it.
  applyMode(getStoredMode(), false);

  // Re-enable transitions after one frame.
  requestAnimationFrame(() => {
    el.classList.remove("no-transition");
  });
}

// ─── Context ────────────────────────────────────────────────────────────────

interface ThemeContextValue {
  setTheme: (theme: ThemeClassName) => void
  setVoice: (voice: VoiceClassName | null) => void
  setMode: (mode: ThemeMode) => void
  themes: typeof THEMES
  voices: typeof VOICES
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ─── Provider ───────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: ReactNode }) {
  const value: ThemeContextValue = {
    setTheme: applyTheme,
    setVoice: applyVoice,
    setMode: (mode) => applyMode(mode, true),
    themes: THEMES,
    voices: VOICES,
  };

  return createElement(ThemeContext.Provider, { value }, children);
}

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within <ThemeProvider>");
  }

  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const voice = useSyncExternalStore(
    subscribeVoice,
    getVoiceSnapshot,
    getVoiceServerSnapshot,
  );
  const modeState = useSyncExternalStore(
    subscribeMode,
    getModeSnapshot,
    getModeServerSnapshot,
  );

  const setTheme = useCallback(
    (next: ThemeClassName) => ctx.setTheme(next),
    [ctx],
  );
  const setVoice = useCallback(
    (next: VoiceClassName | null) => ctx.setVoice(next),
    [ctx],
  );
  const setMode = useCallback((next: ThemeMode) => ctx.setMode(next), [ctx]);

  const currentDef = THEMES.find((t) => t.className === theme) ?? THEMES[0];
  const currentVoiceDef = VOICES.find((v) => v.className === voice) ?? null;

  return {
    /** Current theme CSS class name */
    theme,
    /** Current theme definition with label, description, preview colors */
    current: currentDef,
    /** Set the active theme. Persists to localStorage and updates DOM immediately. */
    setTheme,
    /** All available theme definitions */
    themes: ctx.themes,
    /** Current mode preference: "light" | "dark" | "system" */
    mode: modeState.mode,
    /** Resolved appearance after applying "system": "light" | "dark" */
    resolvedMode: modeState.resolvedMode,
    /** Set the mode. Persists and applies the .light/.dark class immediately. */
    setMode,
    /** Current voice CSS class name, or null for the default instrument */
    voice,
    /** Current voice definition, or null when no voice is active */
    currentVoice: currentVoiceDef,
    /** Set the voice (null clears it). Persists and updates DOM immediately. */
    setVoice,
    /** All available voice definitions */
    voices: ctx.voices,
  } as const;
}

/** Call `listener` whenever the scheme, voice or mode changes. For readers of the cascade (see useMotionTokens). */
export function subscribeThemeChanges(listener: () => void): () => void {
  const offs = [subscribe(listener), subscribeVoice(listener), subscribeMode(listener)];
  return () => offs.forEach((off) => off());
}

// ─── Cycles (for keyboard shortcuts) ────────────────────────────────────────

export function cycleTheme(): void {
  const idx = THEMES.findIndex((t) => t.className === currentTheme);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next.className);
}

/** none → contour → riso → strip-bay → draft → temper → perimeter → none */
export function cycleVoice(): void {
  const order: (VoiceClassName | null)[] = [null, ...VOICE_CLASSNAMES];
  const idx = order.indexOf(currentVoice);
  const next = order[(idx + 1) % order.length]!;
  applyVoice(next);
}

/** dark → light → system → dark. Keeps "follow system" reachable from the key. */
export function cycleMode(): void {
  const order: ThemeMode[] = ["dark", "light", "system"];
  const idx = order.indexOf(currentMode);
  const next = order[(idx + 1) % order.length]!;
  applyMode(next, true);
}

// ─── Keyboard shortcut hooks ────────────────────────────────────────────────

/** The theme keys, as data: a test checks that no default context action takes one. */
export const THEME_KEYS = { theme: "Mod+Shift+T", mode: "Mod+Shift+L", voice: "Mod+Shift+V" } as const;

/** Register Mod+Shift+T (Cmd on Mac, Ctrl on Win/Linux) to cycle themes */
export function useThemeShortcut(): void {
  useHotkey(THEME_KEYS.theme, cycleTheme, {
    meta: { name: "Cycle theme" },
  });
}

/** Register Mod+Shift+L to cycle light/dark/system */
export function useModeShortcut(): void {
  useHotkey(THEME_KEYS.mode, cycleMode, {
    meta: { name: "Cycle light/dark" },
  });
}

/** Register Mod+Shift+V to cycle voices (none included) */
export function useVoiceShortcut(): void {
  useHotkey(THEME_KEYS.voice, cycleVoice, {
    meta: { name: "Cycle voice" },
  });
}

// ─── Utility: SSR class + no-flash inline script ────────────────────────────
// SSR always renders the dark default; the inline script (below) corrects the
// classes pre-paint from localStorage + matchMedia so there is no flash.

export function getSSRThemeClass(): string {
  return `dark ${DEFAULT_THEME}`;
}

/**
 * A blocking inline script for <head>. Runs before first paint: reads the
 * stored theme + mode and the OS preference, then sets the correct classes on
 * <html> so a system-light user never sees a dark flash. Kept dependency-free
 * and defensive (try/catch) because it runs before the bundle loads.
 */
export const NO_FLASH_SCRIPT = `(function(){try{
var d=document.documentElement;
var themes=${JSON.stringify(THEME_CLASSNAMES)};
var voices=${JSON.stringify(VOICE_CLASSNAMES)};
var t=localStorage.getItem('${STORAGE_KEY}');
if(t&&themes.indexOf(t)>-1){themes.forEach(function(c){d.classList.remove(c)});d.classList.add(t);}
var v=localStorage.getItem('${VOICE_STORAGE_KEY}');
if(v&&voices.indexOf(v)>-1){voices.forEach(function(c){d.classList.remove(c)});d.classList.add(v);}
var m=localStorage.getItem('${MODE_STORAGE_KEY}')||'${DEFAULT_MODE}';
var light=m==='light'||(m==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches);
if(light){d.classList.add('light');d.classList.remove('dark');}else{d.classList.add('dark');d.classList.remove('light');}
}catch(e){}})();`;
