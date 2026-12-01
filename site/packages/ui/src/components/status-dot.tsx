import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"
import {
  normalizeTone,
  toneDotVariants,
  tonePingVariants,
  type Tone,
  type ToneLike,
} from "@workspace/ui/lib/tone"

const statusDotVariants = cva("rounded-full shrink-0", {
  variants: {
    size: {
      sm: "size-1.5",
      md: "size-2",
      lg: "size-2.5",
    },
    pulse: {
      false: "",
      pulse: "animate-pulse",
    },
    // `flat` is a solid tone dot. `lit` is a lens with a housing ring, a hot
    // spot and a glow, drawn with box-shadow from `--dot-color`.
    appearance: {
      flat: "",
      lit: "ring-1 ring-border/50",
    },
  },
  defaultVariants: { size: "md", pulse: false, appearance: "flat" },
})

const TONE_VAR: Record<Tone, string> = {
  primary: "var(--color-primary)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  destructive: "var(--color-destructive)",
  info: "var(--color-info)",
  muted: "var(--color-muted-foreground)",
}

const LIT_ON =
  "bg-[radial-gradient(circle_at_50%_35%,rgb(255_255_255/0.45)_0_12%,transparent_30%),linear-gradient(var(--dot-color),var(--dot-color))] shadow-[0_0_0_2px_rgb(0_0_0/0.3),0_0_6px_1px_color-mix(in_oklab,var(--dot-color)_60%,transparent)]"
const LIT_OFF =
  "bg-[color-mix(in_oklab,var(--dot-color)_10%,transparent)] shadow-[0_0_0_2px_rgb(0_0_0/0.3)]"

export type StatusDotProps = Omit<
  VariantProps<typeof statusDotVariants>,
  "pulse"
> & {
  /** Canonical tone (success/warning/destructive/info/muted/primary) or a common alias (active/danger/…). */
  status?: ToneLike
  /**
   * Any CSS colour (`"var(--color-chart-2)"`, `"#e03030"`) in place of a tone. For
   * colour the caller owns, such as a channel's identity hue. Status meaning
   * belongs in `status`.
   */
  color?: string
  /** Whether the indicator is lit. `false` dims the lens (lit) or fades the dot (flat). Default true. */
  on?: boolean
  /**
   * `"pulse"` applies an `animate-pulse` class; `"ping"` renders an
   * absolutely-positioned `animate-ping` halo behind the dot. A literal
   * `true` is accepted for backward compatibility and means `"pulse"`.
   */
  pulse?: boolean | "pulse" | "ping"
  /** Optional muted label rendered after the dot. */
  label?: string
  className?: string
}

function StatusDot({
  size,
  appearance = "flat",
  status = "muted",
  color,
  on = true,
  pulse,
  label,
  className,
}: StatusDotProps) {
  const tone = normalizeTone(status)
  const lit = appearance === "lit"
  // Normalize boolean pulse for backward compatibility: true → "pulse".
  const pulseMode =
    pulse === true ? "pulse" : pulse === false || pulse == null ? false : pulse
  // A lit dot reads its colour from `--dot-color`; a flat dot only needs it
  // when the caller supplies a raw colour.
  const colorStyle =
    lit || color
      ? ({ "--dot-color": color ?? TONE_VAR[tone] } as React.CSSProperties)
      : undefined

  const dotClasses = (animation: typeof pulseMode) =>
    cn(
      statusDotVariants({
        size,
        appearance,
        // The ping halo supplies its own animation; an off dot holds still.
        pulse: animation === "pulse" && on ? "pulse" : false,
      }),
      lit
        ? on
          ? LIT_ON
          : LIT_OFF
        : color
          ? "bg-[var(--dot-color)]"
          : toneDotVariants({ tone }),
      !lit && !on && "opacity-30",
    )

  // Plain case: the dot itself is the root, no wrapper unless we need a label
  // or ping halo. A span (inline-block), not a div, so a dot can sit inside a
  // paragraph or a status word without breaking the markup.
  if (pulseMode !== "ping" && !label) {
    return (
      <span
        data-slot="status-dot"
        data-appearance={appearance}
        style={colorStyle}
        className={cn("inline-block", dotClasses(pulseMode), className)}
      />
    )
  }

  return (
    <span
      data-slot="status-dot"
      data-appearance={appearance}
      style={colorStyle}
      className={cn("inline-flex items-center gap-1.5", className)}
    >
      {pulseMode === "ping" && on ? (
        <span className="relative inline-flex">
          <span className={dotClasses("ping")} />
          <span
            className={cn(
              "absolute inset-0 animate-ping rounded-full",
              statusDotVariants({ size }),
              lit || color
                ? "bg-[color-mix(in_oklab,var(--dot-color)_40%,transparent)]"
                : tonePingVariants({ tone }),
            )}
          />
        </span>
      ) : (
        <span className={dotClasses(pulseMode)} />
      )}
      {label && (
        <span className="text-xs capitalize text-muted-foreground">
          {label}
        </span>
      )}
    </span>
  )
}

export { StatusDot, statusDotVariants }
