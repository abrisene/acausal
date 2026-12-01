import { cn } from "@workspace/ui/lib/utils"

type StatusType = "active" | "warning" | "success" | "inactive" | "muted"

interface StatusPulseProps {
  status: StatusType
  size?: "sm" | "md"
  pulse?: boolean
  label?: string
  className?: string
}

const statusColors: Record<StatusType, string> = {
  active: "bg-primary",
  warning: "bg-amber-500",
  success: "bg-emerald-500",
  inactive: "bg-muted-foreground/50",
  muted: "bg-muted-foreground/30",
}

const pulseColors: Record<StatusType, string> = {
  active: "bg-primary/40",
  warning: "bg-amber-500/40",
  success: "bg-emerald-500/40",
  inactive: "bg-muted-foreground/20",
  muted: "bg-muted-foreground/10",
}

function StatusPulse({
  status,
  size = "sm",
  pulse,
  label,
  className,
}: StatusPulseProps) {
  const showPulse = pulse ?? status === "active"
  const dotSize = size === "sm" ? "size-2" : "size-2.5"
  const pulseSize = size === "sm" ? "size-2" : "size-2.5"

  return (
    <span
      data-slot="status-pulse"
      className={cn("inline-flex items-center gap-1.5", className)}
    >
      <span className="relative inline-flex">
        <span
          className={cn(
            "inline-block rounded-full",
            dotSize,
            statusColors[status]
          )}
        />
        {showPulse && (
          <span
            className={cn(
              "absolute inset-0 animate-ping rounded-full",
              pulseSize,
              pulseColors[status]
            )}
          />
        )}
      </span>
      {label && (
        <span className="text-xs capitalize text-muted-foreground">
          {label}
        </span>
      )}
    </span>
  )
}

export { StatusPulse }
export type { StatusPulseProps, StatusType }
