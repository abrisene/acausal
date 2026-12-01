"use client";

import { useCallback, useSyncExternalStore } from "react";

import { matchesMedia, REDUCED_MOTION_QUERY } from "@workspace/ui/lib/media-query";

/**
 * Whether a CSS media query matches now, following it as the window changes
 * (a phone turned sideways, a desktop window narrowed). SSR-safe: the server
 * snapshot is false, and the client reads the real value after hydration with
 * no mismatch.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === "undefined" || !window.matchMedia) return () => {};
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matchesMedia(query),
    () => false,
  );
}

/** True while the user asks the system for reduced motion. Follows changes live. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY);
}
