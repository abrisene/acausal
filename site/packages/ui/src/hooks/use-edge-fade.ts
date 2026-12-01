"use client";

import * as React from "react";

/**
 * Edge fades for a horizontal scroller: a CSS mask that fades an edge only
 * while content is offscreen on that side. A mask (not a coloured gradient)
 * so the fade follows whatever surface the scroller sits on, in every theme.
 *
 * Returns a ref for the scroll element, an onScroll handler, and the style
 * to spread on it. Re-measures on mount, on resize of the scroller or its
 * content, and whenever `deps` change (pass the item count).
 */
export function useEdgeFade<T extends HTMLElement>(deps: React.DependencyList = [], fadePx = 10) {
  const ref = React.useRef<T>(null);
  const [edges, setEdges] = React.useState({ canLeft: false, canRight: false });

  const measure = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const overflow = el.scrollWidth - el.clientWidth > 1;
    const canLeft = overflow && el.scrollLeft > 1;
    const canRight = overflow && el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((prev) =>
      prev.canLeft === canLeft && prev.canRight === canRight ? prev : { canLeft, canRight },
    );
  }, []);

  // DOM measurement: the fade is derived from real scroll geometry.
  React.useLayoutEffect(() => {
    measure();
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  const stops: string[] = [edges.canLeft ? "transparent" : "#000", `#000 ${fadePx}px`];
  if (edges.canRight) stops.push(`#000 calc(100% - ${fadePx}px)`, "transparent");
  else stops.push("#000");
  const maskImage = `linear-gradient(to right, ${stops.join(", ")})`;

  return {
    ref,
    onScroll: measure,
    style: { maskImage, WebkitMaskImage: maskImage } as React.CSSProperties,
    edges,
  };
}
