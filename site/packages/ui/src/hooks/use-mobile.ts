"use client";

import { useMediaQuery } from "@workspace/ui/hooks/use-media-query";
import { belowBreakpointQuery } from "@workspace/ui/lib/media-query";

/**
 * True below the `md` breakpoint. The width comes from the `--breakpoint-md`
 * theme token, so this hook and the `md:` classes switch at the same pixel.
 */
export function useIsMobile(): boolean {
  return useMediaQuery(belowBreakpointQuery("md"));
}
