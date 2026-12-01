import { cva } from "class-variance-authority";

import { normalizeTone, type ToneLike } from "@workspace/ui/lib/tone";

/*
 * Chosen or pressed: one treatment with three named looks (owner decision,
 * 2026-11-16, decision 3 of the component consistency audit: "These should
 * all be variants - default should depend on the actual use case. Lean
 * towards B / C in most cases.").
 *
 *   quiet    (A) a quiet filled background
 *   primary  (B) the primary fill
 *   tint     (C) a tint of the tone colour (primary unless a tone is given)
 *
 * The classes use the `chosen` variant (globals.css), which matches
 * aria-pressed, aria-checked, aria-selected or aria-current, and
 * data-pressed. So a control announces its state and the look follows; a
 * site never picks a variant with a ternary. Give the unchosen control its
 * resting look (ghost, outline), set the state attribute, and add
 * `pressedLook({ look })`. Sigil's Button, Toggle and ToggleGroup take a
 * `pressedLook` prop that does this.
 *
 * Which look by use (each component's default; the table is in
 * docs/DESIGN-TOKENS.md §12.3):
 * - One choice among peers that sets a mode or a view: primary.
 * - A tool chosen in a toolbar, an on/off toggle, a filter chip: tint.
 * - A running state on an action whose label already says it (Play shows
 *   Pause): quiet, through data-pressed, since the label announces it.
 */

export const PRESSED_LOOKS = ["quiet", "primary", "tint"] as const;

export type PressedLook = (typeof PRESSED_LOOKS)[number];

const pressedVariants = cva("", {
  variants: {
    look: { quiet: "", primary: "", tint: "" },
    tone: { primary: "", success: "", warning: "", destructive: "", info: "", muted: "" },
  },
  compoundVariants: [
    { look: "quiet", className: "chosen:border-transparent chosen:bg-muted chosen:text-foreground" },
    {
      look: "primary",
      className:
        "chosen:border-transparent chosen:bg-primary chosen:text-primary-foreground chosen:hover:bg-primary/80 chosen:hover:text-primary-foreground",
    },
    { look: "tint", tone: "primary", className: "chosen:border-primary/40 chosen:bg-primary/12 chosen:text-primary-text" },
    { look: "tint", tone: "success", className: "chosen:border-success/40 chosen:bg-success/12 chosen:text-success-text" },
    { look: "tint", tone: "warning", className: "chosen:border-warning/40 chosen:bg-warning/12 chosen:text-warning-text" },
    { look: "tint", tone: "destructive", className: "chosen:border-destructive/40 chosen:bg-destructive/12 chosen:text-destructive" },
    { look: "tint", tone: "info", className: "chosen:border-info/40 chosen:bg-info/12 chosen:text-info-text" },
    { look: "tint", tone: "muted", className: "chosen:border-border chosen:bg-muted chosen:text-foreground" },
  ],
  defaultVariants: { look: "primary", tone: "primary" },
});

/** The classes that draw the chosen state in `look` (and `tone`, for tint). */
export function pressedLook({ look = "primary", tone = "primary" }: { look?: PressedLook; tone?: ToneLike } = {}) {
  return pressedVariants({ look, tone: normalizeTone(tone) });
}
