import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

interface EmptyStateProps {
  icon?: React.ReactNode
  heading: string
  description: string
  action?: React.ReactNode
  className?: string
}

function EmptyState({
  icon,
  heading,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-4 text-muted-foreground [&_svg]:size-10">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-medium text-foreground">{heading}</h3>
      <p className="mt-1.5 max-w-sm text-xs text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export { EmptyState }
export type { EmptyStateProps }
