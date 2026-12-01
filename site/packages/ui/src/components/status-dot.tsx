import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const statusDotVariants = cva("rounded-full shrink-0", {
  variants: {
    size: {
      sm: "size-1.5",
      md: "size-2",
      lg: "size-2.5",
    },
    status: {
      active: "bg-emerald-400",
      warning: "bg-amber-400",
      danger: "bg-red-400",
      info: "bg-blue-400",
      muted: "bg-muted-foreground/30",
    },
    pulse: {
      true: "animate-pulse",
      false: "",
    },
  },
  defaultVariants: { size: "md", status: "muted", pulse: false },
})

export type StatusDotProps = VariantProps<typeof statusDotVariants> & {
  className?: string
}

function StatusDot({ size, status, pulse, className }: StatusDotProps) {
  return (
    <div
      data-slot="status-dot"
      className={cn(statusDotVariants({ size, status, pulse }), className)}
    />
  )
}

export { StatusDot, statusDotVariants }
