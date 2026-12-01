/*
 * The panel frame (owner decision, 2026-11-16, decision 4 of the component
 * consistency audit): a panel is framed by a border in the border colour,
 * not a ring. A border takes a voice's ink (Riso, Strip Bay and the other
 * ink-border voices restyle `border-border`); a `ring-foreground/10` frame
 * does not.
 *
 * A panel is a surface that holds content at page level: a card, a tile,
 * a queue, a detail panel, a record card, a code surface. It puts
 * `panelFrame` on its root through `cn`, with its own padding:
 *
 *   className={cn(panelFrame, "p-3", className)}
 *
 * The panel radius is 12 px (owner decision, 2026-11-17), so the frame
 * carries it as `rounded-lg` and a panel draws no radius of its own.
 * The frame clips what it holds to its radius (`overflow-clip`, owner
 * review, 2026-11-17: "Square edges ignoring border radius"), so a filled
 * row, a selected row or a hover fill never paints past the rounded corner,
 * and no child has to know it is first or last. `clip` makes no scroll
 * container, so sticky children still stick to the page's scroller. A child
 * that touches the frame's edge and takes focus draws `focusRingInset`, since
 * an outside ring would be clipped. A popover anchored inside is portalled
 * and is not clipped.
 *
 * Overlays (menus, popovers, dialogs) are not panels; they keep their own
 * stock frame and shadow.
 * `min-w-0` goes with the clip: unlike `overflow: hidden`, `overflow: clip` leaves a grid or flex item at the width of
 * its content, which pushed /examples/timeline-editor to 618 px at a 375 px viewport (measured; the page check caught it).
 * `pnpm lint:code` fails on a ring drawn as a frame (rule `panel-ring`)
 * and on a rounded class beside `panelFrame` (rule `panel-radius`).
 */

export const panelFrame = "min-w-0 overflow-clip rounded-lg border border-border bg-card text-card-foreground";
