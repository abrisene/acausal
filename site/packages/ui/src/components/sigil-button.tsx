import type { VariantProps } from "class-variance-authority"

import {
  Button as StockButton,
  buttonVariants as stockButtonVariants,
} from "@workspace/ui/components/button"
import { Hint } from "@workspace/ui/components/tooltip"
import { controlHeight, controlSquare, type ControlSize } from "@workspace/ui/lib/control-size"
import { cn } from "@workspace/ui/lib/utils"
import { pressedLook, type PressedLook } from "@workspace/ui/lib/pressed"

/*
 * Sigil's Button: stock Button (button.tsx stays as shadcn ships it) with
 * Sigil's additions on top (owner decision, 2026-11-16, decisions 2 and 7).
 *
 * - Sizes are the one control scale: xs 20, sm 24, md 28, lg 32, xl 40 px,
 *   md by default, with the --control-* tokens as the heights. Icon-only
 *   buttons take `icon-xs` … `icon-xl`, a square of the same heights.
 *   `default` and `icon` are stock's names for md and icon-md; they keep
 *   working, and Sigil code writes `md` and `icon-md`.
 * - `title` is drawn by Sigil's Tooltip (Hint), never by the browser, and an
 *   icon-only button keeps its title as its accessible name unless one is
 *   given (decision 7 moved this here from the stock file).
 * - Chosen or pressed (decision 3): `pressed` sets aria-pressed, and the
 *   chosen look comes from lib/pressed. `pressedLook` picks quiet, primary
 *   (the default) or tint. Give the button its resting variant (ghost,
 *   outline); never switch `variant` on the state.
 *
 * Sigil code imports Button from here. The design rules (rule
 * `stock-import`) names any Sigil file that imports the stock file instead.
 */

type StockSize = NonNullable<VariantProps<typeof stockButtonVariants>["size"]>
type IconSize = `icon-${ControlSize}`
type ButtonSize = ControlSize | IconSize | "default" | "icon"

const STOCK_SIZE: Record<ButtonSize, StockSize> = {
  xs: "xs",
  sm: "sm",
  md: "default",
  default: "default",
  lg: "lg",
  xl: "lg",
  "icon-xs": "icon-xs",
  "icon-sm": "icon-sm",
  "icon-md": "icon",
  icon: "icon",
  "icon-lg": "icon-lg",
  "icon-xl": "icon-lg",
}

function scaleClass(size: ButtonSize): string {
  if (size === "default") return controlHeight.md
  if (size === "icon") return controlSquare.md
  if (size.startsWith("icon-")) return controlSquare[size.slice(5) as ControlSize]
  // xl has no stock size: lg's padding with the 40 px height.
  return size === "xl" ? cn(controlHeight.xl, "px-3") : controlHeight[size as ControlSize]
}

type ButtonVariantProps = Omit<VariantProps<typeof stockButtonVariants>, "size"> & {
  size?: ButtonSize | null
  className?: string
}

function buttonVariants({ size, className, ...rest }: ButtonVariantProps = {}) {
  const scale = size ?? "md"
  return cn(stockButtonVariants({ ...rest, size: STOCK_SIZE[scale] }), scaleClass(scale), className)
}

type ButtonProps = Omit<React.ComponentProps<typeof StockButton>, "size"> & {
  /** A size on the control scale, md by default; `icon-*` for an icon-only button. */
  size?: ButtonSize
  /** A toggle button's state. Sets aria-pressed; the chosen look follows it. */
  pressed?: boolean
  /** How the chosen state looks (lib/pressed): primary by default. */
  pressedLook?: PressedLook
}

function Button({ size = "md", pressed, pressedLook: look, title, className, ...props }: ButtonProps) {
  const choosable = pressed !== undefined || look !== undefined
  const iconOnly = size === "icon" || size.startsWith("icon-")
  return (
    <Hint label={title}>
      <StockButton
        // Named here so Hint's trigger keeps it: the slot stays "button" with or without a title.
        data-slot="button"
        size={STOCK_SIZE[size]}
        aria-pressed={pressed}
        aria-label={iconOnly && typeof title === "string" ? title : undefined}
        className={cn(scaleClass(size), choosable && pressedLook({ look }), className)}
        {...props}
      />
    </Hint>
  )
}

export { Button, buttonVariants, type ButtonSize }
