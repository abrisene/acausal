"use client"

// Chip — the one small-pill primitive. Badge, ToneChip, PillBar's pills,
// StatusBadge and the attachment/file chips are all this shape: a bordered
// pill holding an optional icon, a label and an optional count or remove
// button. Their differences are variants here, not separate components.
//
// One rule for colour: a chip shows its tone when it is static or pressed,
// and is neutral when it is an unpressed toggle. Tone comes from lib/tone, so
// each tone means one thing in every theme. `appearance` picks how strongly
// the lit state shows (soft tint or solid fill).
//
// Host element: a <span> by default; `interactive` makes it a <button>; any
// other host (a SelectTrigger, a Link, a base-ui Toggle) goes through
// `render`. ChipGroup composes chips into a single- or multi-select row that
// scrolls sideways with edge fades.

import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { cva, type VariantProps } from "class-variance-authority"
import { revealControls } from "@workspace/ui/lib/reveal-controls"
import { XIcon } from "lucide-react"

import { useEdgeFade } from "@workspace/ui/hooks/use-edge-fade"
import { normalizeTone, type Tone, type ToneLike } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"
import { focusRing } from "@workspace/ui/lib/focus-ring"
import { DEFAULT_CONTROL_SIZE, controlHeight } from "@workspace/ui/lib/control-size"

const SOFT: Record<Tone, string> = {
  primary: "border-primary/40 bg-primary/12 text-primary-text",
  success: "border-success/40 bg-success/12 text-success-text",
  warning: "border-warning/40 bg-warning/12 text-warning-text",
  destructive: "border-destructive/40 bg-destructive/12 text-destructive",
  info: "border-info/40 bg-info/12 text-info-text",
  muted: "border-border bg-muted text-muted-foreground",
}

const SOLID: Record<Tone, string> = {
  primary: "border-transparent bg-primary text-primary-foreground",
  success: "border-transparent bg-success text-success-foreground",
  warning: "border-transparent bg-warning text-warning-foreground",
  destructive: "border-transparent bg-destructive text-destructive-foreground",
  info: "border-transparent bg-info text-info-foreground",
  muted: "border-transparent bg-muted text-foreground",
}

const OUTLINE: Record<Tone, string> = {
  primary: "border-primary/40 bg-transparent text-primary-text",
  success: "border-success/40 bg-transparent text-success-text",
  warning: "border-warning/40 bg-transparent text-warning-text",
  destructive: "border-destructive/40 bg-transparent text-destructive",
  info: "border-info/40 bg-transparent text-info-text",
  muted: "border-border bg-transparent text-foreground",
}

const APPEARANCE = { soft: SOFT, solid: SOLID, outline: OUTLINE } as const

const chipVariants = cva(
  [
    "group/chip group/reveal-inner inline-flex w-fit min-w-0 shrink-0 items-center justify-center gap-1 border font-medium whitespace-nowrap",
    `transition-colors ${focusRing}`,
    "disabled:pointer-events-none disabled:opacity-50 [&>svg]:pointer-events-none [&>svg]:shrink-0",
    // An unpressed toggle (or an unchecked radio chip) is neutral, whatever its
    // tone. aria-[…=false] utilities are emitted after the plain tone classes,
    // so they win.
    "aria-[pressed=false]:border-border aria-[pressed=false]:bg-transparent aria-[pressed=false]:text-muted-foreground",
    "aria-[checked=false]:border-border aria-[checked=false]:bg-transparent aria-[checked=false]:text-muted-foreground",
  ].join(" "),
  {
    variants: {
      size: {
        xs: `${controlHeight.xs} px-2 text-2xs [&>svg]:size-2.5`,
        sm: `${controlHeight.sm} px-2 text-xs [&>svg]:size-3`,
        md: `${controlHeight.md} px-2.5 text-xs [&>svg]:size-3.5`,
        lg: `${controlHeight.lg} px-3 text-xs [&>svg]:size-4`,
      },
      shape: {
        pill: "rounded-full",
        rounded: "rounded-md",
      },
      interactive: {
        // Narrow viewports are thumbed, not clicked. The chip itself is 36 px
        // there; an invisible ::before extends the hit area 5 px above and
        // below to 44 px, so the target is real and the row does not grow.
        true: "relative cursor-pointer max-sm:h-9 max-sm:before:absolute max-sm:before:inset-x-0 max-sm:before:-inset-y-[5px] max-sm:before:content-[''] hover:border-foreground/25 aria-[pressed=false]:hover:text-foreground aria-[checked=false]:hover:text-foreground",
        false: "",
      },
    },
    defaultVariants: { size: DEFAULT_CONTROL_SIZE, shape: "pill", interactive: false },
  },
)

export type ChipAppearance = keyof typeof APPEARANCE

export type ChipProps = useRender.ComponentProps<"span"> &
  VariantProps<typeof chipVariants> & {
    /** Canonical tone or a common alias (active, danger, …). Default muted. */
    tone?: ToneLike
    /** How the lit state shows: tinted (default), filled, or outlined. */
    appearance?: ChipAppearance
  }

/** The chip's classes, for a host that only takes a className. */
export function chipClassName({
  tone = "muted",
  appearance = "soft",
  size,
  shape,
  interactive,
  className,
}: Omit<ChipProps, "render" | "children"> = {}) {
  const t = normalizeTone(tone)
  return cn(
    chipVariants({ size, shape, interactive }),
    APPEARANCE[appearance][t],
    className,
  )
}

function Chip({
  className,
  tone,
  appearance,
  size,
  shape,
  interactive,
  render,
  ...props
}: ChipProps) {
  return useRender({
    defaultTagName: interactive ? ("button" as "span") : "span",
    props: mergeProps<"span">(
      {
        className: chipClassName({ tone, appearance, size, shape, interactive, className }),
        ...(interactive && !render ? ({ type: "button" } as object) : {}),
      },
      props,
    ),
    render,
    state: { slot: "chip", tone: normalizeTone(tone ?? "muted") },
  })
}

/** A trailing count. Its tint follows the chip's text colour in every state. */
function ChipCount({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="chip-count"
      className={cn(
        "-mr-0.5 ml-0.5 shrink-0 rounded-full bg-current/15 px-1.5 font-mono text-2xs leading-4 tabular-nums",
        className,
      )}
      {...props}
    />
  )
}

/**
 * A trailing remove button (attachments, applied filters). It shows when the pointer rests on its
 * chip or focus is in it (revealControls, scope inner: the chip may sit in a row of its own).
 * `reveal="always"` draws it at rest.
 */
function ChipRemove({
  className,
  label = "Remove",
  reveal,
  ...props
}: React.ComponentProps<"button"> & { label?: string; reveal?: "hover" | "always" }) {
  return (
    <button
      type="button"
      data-slot="chip-remove"
      aria-label={label}
      className={cn(
        `-mr-1 ml-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full hover:bg-current/15 ${focusRing}`,
        reveal === "always" ? "opacity-60 hover:opacity-100" : revealControls({ scope: "inner" }),
        className,
      )}
      {...props}
    >
      <XIcon className="size-3" />
    </button>
  )
}

// ── ChipGroup ────────────────────────────────────────────────────────────

interface ChipGroupContextValue {
  size: ChipProps["size"]
  shape: ChipProps["shape"]
  tone: ToneLike
  appearance: ChipAppearance
}

const ChipGroupContext = React.createContext<ChipGroupContextValue | null>(null)

export type ChipGroupProps = {
  /** Pressed values. */
  value: string[]
  onValueChange: (value: string[]) => void
  /** Allow several pressed chips. Default single. */
  multiple?: boolean
  /** Single-select only: allow pressing the active chip to clear it. Default false. */
  deselectable?: boolean
  /** Lit tone for pressed chips. Default primary (the selected state). */
  tone?: ToneLike
  appearance?: ChipAppearance
  size?: ChipProps["size"]
  shape?: ChipProps["shape"]
  "aria-label"?: string
  className?: string
  children: React.ReactNode
}

/**
 * A row of toggle chips: single or multi select, keyboard roving focus from
 * base-ui ToggleGroup, and a sideways scroller whose edges fade only while
 * chips are offscreen on that side.
 */
function ChipGroup({
  value,
  onValueChange,
  multiple = false,
  deselectable = false,
  tone = "primary",
  appearance = "soft",
  size = DEFAULT_CONTROL_SIZE,
  shape = "pill",
  className,
  children,
  ...aria
}: ChipGroupProps) {
  const count = React.Children.count(children)
  const fade = useEdgeFade<HTMLDivElement>([count])
  return (
    <div
      ref={fade.ref}
      onScroll={fade.onScroll}
      style={fade.style}
      className={cn(
        "overflow-x-auto overflow-y-hidden overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <ToggleGroup
        value={value}
        multiple={multiple}
        onValueChange={(next) => {
          if (!multiple && !deselectable && next.length === 0) return
          onValueChange(next)
        }}
        aria-label={aria["aria-label"]}
        // py on phones keeps the chips' 44 px hit areas inside the scroller,
        // which clips vertically.
        className="flex w-max items-center gap-1.5 py-0.5 max-sm:py-1"
      >
        <ChipGroupContext.Provider value={{ size, shape, tone, appearance }}>
          {children}
        </ChipGroupContext.Provider>
      </ToggleGroup>
    </div>
  )
}

/** One chip in a ChipGroup. Pressed state comes from the group. */
function ChipGroupItem({
  value,
  className,
  children,
  disabled,
}: {
  value: string
  className?: string
  children: React.ReactNode
  disabled?: boolean
}) {
  const ctx = React.useContext(ChipGroupContext)
  if (!ctx) throw new Error("ChipGroupItem must be used within <ChipGroup>")
  return (
    <Toggle
      value={value}
      disabled={disabled}
      className={chipClassName({ ...ctx, interactive: true, className })}
    >
      {children}
    </Toggle>
  )
}

export { Chip, ChipCount, ChipRemove, ChipGroup, ChipGroupItem, chipVariants }
