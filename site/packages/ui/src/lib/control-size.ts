/*
 * One size scale for every control (owner decision, 2026-11-16, decision 2 of the
 * component consistency audit): xs 20, sm 24, md 28, lg 32, xl 40 px, and md
 * is the default. The heights are the --control-* tokens in globals.css.
 *
 * A control's `size` prop is typed `ControlSize` (or a subset of it), and its
 * CVA size variant takes its height from `controlHeight` (a box with its own
 * width) or `controlSquare` (an icon-only box):
 *
 *   size: { sm: cn(controlHeight.sm, "px-2"), md: cn(controlHeight.md, "px-2.5") }
 *
 * A control beside a field takes the field's size, so a row keeps one height.
 * On a coarse pointer a dense control grows its hit area to 44 px with
 * padding or an overlay and keeps its drawn height.
 */

export const CONTROL_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

export type ControlSize = (typeof CONTROL_SIZES)[number];

export const DEFAULT_CONTROL_SIZE = "md" satisfies ControlSize;

export const controlHeight = {
  xs: "h-(--control-xs)",
  sm: "h-(--control-sm)",
  md: "h-(--control-md)",
  lg: "h-(--control-lg)",
  xl: "h-(--control-xl)",
} as const satisfies Record<ControlSize, string>;

export const controlSquare = {
  xs: "size-(--control-xs)",
  sm: "size-(--control-sm)",
  md: "size-(--control-md)",
  lg: "size-(--control-lg)",
  xl: "size-(--control-xl)",
} as const satisfies Record<ControlSize, string>;
