/*
 * The one focus indicator (owner decision, 2026-11-16, decision 1 of the component
 * consistency audit): a 2 px ring in the ring colour at 30 percent, shown on
 * keyboard focus. A bordered control also turns its border to the ring
 * colour, as stock Button and Input do.
 *
 * Every Sigil control draws focus with one of these strings, through `cn`:
 *
 *   className={cn("rounded-md px-2", focusRing, className)}
 *
 * - `focusRing` goes on the element that takes focus.
 * - `focusRingWithin` goes on a frame whose focusable child draws no ring of
 *   its own (an input group, a stepper around a bare input). The child sets
 *   `outline-none` and no ring, so one ring shows, not two.
 * - `focusRingInset` is `focusRing` drawn inside the box, for a cell or row
 *   whose scroll container would clip an outside ring.
 *
 * Passed last to `cn`, either string also replaces a stock part's own ring
 * (tailwind-merge drops the conflicting width and colour), which is how a
 * Sigil wrapper brings a stock file onto the recipe without editing it.
 * `pnpm lint:code` (rule `focus-ring`) fails on any other focus ring in
 * Sigil's own files.
 */

export const focusRing =
  "outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export const focusRingInset = `${focusRing} focus-visible:ring-inset`;

export const focusRingWithin =
  "has-[:focus-visible]:border-ring has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/30";

/*
 * The ring drawn on a thumb that follows an invisible `peer` input (a native
 * range input under a drawn handle). It shows when the input has keyboard
 * focus, whether the thumb is the input's sibling or sits inside one. It
 * leaves the thumb's border alone, since that border carries status.
 */
export const focusRingPeer =
  "peer-focus-visible:ring-2 peer-focus-visible:ring-ring/30 in-[.peer:focus-visible~*]:ring-2 in-[.peer:focus-visible~*]:ring-ring/30";
