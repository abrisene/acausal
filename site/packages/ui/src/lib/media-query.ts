/**
 * Media-query helpers shared by hooks and event handlers. One place builds
 * the queries and reads the breakpoint token, so a component, a hook and a
 * stylesheet cannot disagree about where "mobile" starts.
 */

/** The reduced-motion preference as a media query. */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Tailwind's default breakpoints, used only when the token is not on the page. */
const DEFAULT_BREAKPOINTS: Record<string, string> = {
  sm: "40rem",
  md: "48rem",
  lg: "64rem",
  xl: "80rem",
  "2xl": "96rem",
};

/**
 * The width of a breakpoint, read from the `--breakpoint-<name>` theme token
 * (the same value the `md:` variant compiles from). Falls back to Tailwind's
 * default where there is no document or the token is not emitted.
 */
export function readBreakpoint(name: string = "md"): string {
  const fallback = DEFAULT_BREAKPOINTS[name] ?? DEFAULT_BREAKPOINTS.md;
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--breakpoint-${name}`)
    .trim();
  return value || fallback;
}

/** `(width < <breakpoint>)` — true below the named breakpoint. */
export function belowBreakpointQuery(name: string = "md"): string {
  return `(width < ${readBreakpoint(name)})`;
}

/** Whether a media query matches right now. False without a window. */
export function matchesMedia(query: string): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(query).matches);
}

/** One-shot read of the reduced-motion preference, for event handlers and effects. */
export function prefersReducedMotion(): boolean {
  return matchesMedia(REDUCED_MOTION_QUERY);
}
