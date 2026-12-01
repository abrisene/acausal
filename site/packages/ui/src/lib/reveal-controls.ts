import { cva, type VariantProps } from "class-variance-authority";
import type { CSSProperties } from "react";

/*
 * Controls that belong to an entity (a row's remove button, its drag handle,
 * its menu; a card's actions; a chip's x) and show when the pointer rests on
 * that entity (owner decision, 2026-11-17; docs/DESIGN-TOKENS.md §12.9):
 *
 *   const ref = useWarmList()
 *   <ul ref={ref} className={revealList()}>
 *     <li className={cn(revealEntity(), "flex items-center gap-2")}>
 *       {row.title}
 *       <div className={cn(revealControls(), "ml-auto flex gap-1")}>
 *         <Button size="icon-xs" variant="ghost" aria-label={`Remove ${row.title}`}>…</Button>
 *       </div>
 *     </li>
 *   </ul>
 *
 * - At rest the controls are transparent and take no pointer. They keep their
 *   space, stay in the accessibility tree and stay in tab order.
 * - The pointer rests on the entity: after the delay (--reveal-delay, 200ms) the
 *   controls fade in (--reveal-duration, 180ms, an ease-in-out curve: a sharp ease-out
 *   reached 52% of the way in the first frame and read as a pop, measured 2026-11-18). The pointer leaves: they hide at once.
 * - Once one entity's controls have shown, the list is warm (data-warm, set by
 *   useWarmList): a sibling's controls show at once. The list goes cold
 *   --reveal-cooldown (300ms) after the pointer leaves it. Set any of the three
 *   variables on an ancestor to tune the timing; the recipe holds the defaults.
 *   They are the public knobs: --reveal-delay, --reveal-duration, --reveal-cooldown
 *   (any CSS time; the cooldown in ms), --reveal-easing (any timing function).
 *   `revealStyle({ delayMs, fadeMs, cooldownMs })` sets them as a style object on the
 *   list or any ancestor, so an app can tune the timing as data. Use the default
 *   `delay` variant with it: a step sets --reveal-delay on the controls themselves.
 *   The `delay` variant sets --reveal-delay on the controls: none 0, short 100ms,
 *   default 200ms, long 500ms (the steps below).
 * - data-kept on the controls, or inside them, keeps them shown (an upload in flight,
 *   an error the person has not read).
 * - Focus anywhere in the entity shows its controls at once. A control that is
 *   open (aria-expanded, data-popup-open), pressed (aria-pressed) or being
 *   dragged (data-dragging) keeps them shown, and so does data-revealed on the entity.
 * - A device with no hover (touch, a coarse pointer) shows the controls all the
 *   time, as does reveal="always".
 * - prefers-reduced-motion keeps the delay and drops the fade.
 *
 * Delay steps, and what supports them (a hover delay keeps a pointer passing over
 * a list from flashing controls; tooltips are the nearest published practice):
 *   none    0ms     controls the person is already reaching for
 *   short   100ms   the quick end
 *   default 200ms   owner decision, 2026-11-18. The basis is a delayed first show with an
 *                   instant skip between neighbours, about 200ms
 *                   (https://blog.master.dev/tooltips-need-a-delay-and-then-they-need-to-skip-it/): a rest,
 *                   not a pass, and shorter than tooltips because these controls are the row's own
 *   long    500ms   SAP Fiori: mouse-hover entry delay 500ms, to prevent accidental
 *                   activation (https://www.sap.com/design-system/fiori-design-web/v1-145/foundations/interaction/timing);
 *                   Visa: up to 500ms, none for focus (https://design.visa.com/components/tooltip/usage/)
 * Other published defaults: Radix tooltip 700ms (https://www.radix-ui.com/primitives/docs/components/tooltip).
 * The skip between neighbours in that source is the warm list here.
 *
 * Tailwind's named groups match any ancestor, not the nearest. A card that holds
 * a chip (or an objective that holds story rows) would reveal the chip's x when
 * the pointer is on the card. The inner entity, its list and its controls take
 * scope="inner", a second set of group names, so the x waits for the chip.
 * One level of nesting is covered.
 *
 * Tailwind reads class names from the source, so each class is written out in
 * full; the two scopes differ only in the group names.
 *
 * The fade's transition is !important: globals.css drops every transition under
 * reduced motion with an unlayered `transition: none !important`, which would
 * also drop the delay, and the delay is not motion. A layered !important beats
 * an unlayered one. Reduced motion is handled here instead (--reveal-fade is 0s).
 *
 * The recipe sets --reveal-wait and --reveal-run only in the shown states, so
 * the hidden state has no transition: the hide is at once.
 */

/** Marks the controls so useWarmList can tell their fade from other fades in the list. */
export const REVEAL_CONTROLS_MARK = { row: "reveal-controls", inner: "reveal-controls-inner" } as const;

export const revealEntity = cva("", {
  variants: { scope: { row: "group/reveal", inner: "group/reveal-inner" } },
  defaultVariants: { scope: "row" },
});

export const revealList = cva("", {
  variants: { scope: { row: "group/reveal-list", inner: "group/reveal-inner-list" } },
  defaultVariants: { scope: "row" },
});

export const revealControls = cva(
  [
    // The fade in use: the duration, or 0s under reduced motion.
    "[--reveal-fade:var(--reveal-duration,180ms)] motion-reduce:[--reveal-fade:0s]",
    // The fade's own transition; the variables read here are set by the shown states below.
    "[transition:opacity_var(--reveal-run,0s)_var(--reveal-easing,cubic-bezier(0.4,0,0.2,1))_var(--reveal-wait,0s)]!",
  ],
  {
    variants: {
      reveal: {
        // Hidden only where there is a hover; shown states below beat it by specificity.
        hover: "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:pointer-events-none",
        always: "",
      },
      scope: { row: REVEAL_CONTROLS_MARK.row, inner: REVEAL_CONTROLS_MARK.inner },
      // Sets --reveal-delay on the controls; default sets nothing, so an ancestor's variable still tunes it.
      delay: { none: "[--reveal-delay:0ms]", short: "[--reveal-delay:100ms]", default: "", long: "[--reveal-delay:500ms]" },
    },
    compoundVariants: [
      {
        reveal: "hover",
        scope: "row",
        className: [
          // Pointer on the entity: wait, then fade in. A warm list waits for nothing (stacked group variants outrank plain hover).
          "group-hover/reveal:opacity-100 group-hover/reveal:pointer-events-auto group-hover/reveal:[--reveal-wait:var(--reveal-delay,200ms)] group-hover/reveal:[--reveal-run:var(--reveal-fade)]",
          "group-data-[warm]/reveal-list:group-hover/reveal:[--reveal-wait:0s] group-data-[warm]/reveal-list:group-hover/reveal:[--reveal-run:0s]",
          // Focus in the entity, or the entity flagged data-revealed: shown at once.
          "group-focus-within/reveal:opacity-100 group-focus-within/reveal:pointer-events-auto",
          "group-data-[revealed]/reveal:opacity-100 group-data-[revealed]/reveal:pointer-events-auto",
          // The controls, or one inside them, open, pressed or dragged (no plain variant matches a descendant's attributes in one rule).
          "[&:is([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept],:has([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept]))]:opacity-100 [&:is([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept],:has([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept]))]:pointer-events-auto",
        ],
      },
      {
        reveal: "hover",
        scope: "inner",
        className: [
          "group-hover/reveal-inner:opacity-100 group-hover/reveal-inner:pointer-events-auto group-hover/reveal-inner:[--reveal-wait:var(--reveal-delay,200ms)] group-hover/reveal-inner:[--reveal-run:var(--reveal-fade)]",
          "group-data-[warm]/reveal-inner-list:group-hover/reveal-inner:[--reveal-wait:0s] group-data-[warm]/reveal-inner-list:group-hover/reveal-inner:[--reveal-run:0s]",
          "group-focus-within/reveal-inner:opacity-100 group-focus-within/reveal-inner:pointer-events-auto",
          "group-data-[revealed]/reveal-inner:opacity-100 group-data-[revealed]/reveal-inner:pointer-events-auto",
          "[&:is([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept],:has([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept]))]:opacity-100 [&:is([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept],:has([aria-expanded=true],[data-popup-open],[aria-pressed=true],[data-dragging],[data-kept]))]:pointer-events-auto",
        ],
      },
    ],
    defaultVariants: { reveal: "hover", scope: "row", delay: "default" },
  },
);

export type RevealControlsProps = VariantProps<typeof revealControls>;

/**
 * The timing knobs as a style object, for the list or any ancestor of it. Leave a value out to keep the default
 * (delay 200, fade 180, cooldown 300). Controls with a `delay` step other than "default" keep their own delay.
 */
export function revealStyle({ delayMs, fadeMs, cooldownMs, easing }: { delayMs?: number; fadeMs?: number; cooldownMs?: number; easing?: string } = {}): CSSProperties {
  const style: Record<string, string> = {};
  if (delayMs !== undefined) style["--reveal-delay"] = `${delayMs}ms`;
  if (fadeMs !== undefined) style["--reveal-duration"] = `${fadeMs}ms`;
  if (cooldownMs !== undefined) style["--reveal-cooldown"] = `${cooldownMs}ms`;
  if (easing !== undefined) style["--reveal-easing"] = easing;
  return style as CSSProperties;
}
