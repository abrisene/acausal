import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const meterTrackVariants = cva("bg-muted rounded-full overflow-hidden", {
  variants: {
    size: {
      sm: "h-1",
      md: "h-1.5",
      lg: "h-2",
    },
  },
  defaultVariants: { size: "sm" },
})

const meterFillVariants = cva("h-full rounded-full transition-all", {
  variants: {
    color: {
      primary: "bg-primary",
      positive: "bg-emerald-400",
      warning: "bg-amber-400",
      danger: "bg-red-400",
      info: "bg-blue-400",
      muted: "bg-foreground/20",
    },
  },
  defaultVariants: { color: "muted" },
})

export type MeterProps = {
  /** Current value */
  value: number
  /** Maximum value (default: 1) */
  max?: number
  className?: string
} & VariantProps<typeof meterTrackVariants> &
  VariantProps<typeof meterFillVariants>

function Meter({ value, max = 1, size, color, className }: MeterProps) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)))
  return (
    <div
      data-slot="meter"
      className={cn(meterTrackVariants({ size }), className)}
    >
      <div
        className={cn(meterFillVariants({ color }))}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export { Meter, meterTrackVariants, meterFillVariants }
