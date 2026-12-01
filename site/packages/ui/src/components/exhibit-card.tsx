"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

interface ExhibitCardProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  controls?: React.ReactNode
  className?: string
  defaultExpanded?: boolean
}

function ExhibitCard({
  title,
  subtitle,
  children,
  controls,
  className,
  defaultExpanded = false,
}: ExhibitCardProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded)
  const hasControls = controls != null

  return (
    <div
      data-slot="exhibit-card"
      className={cn(
        "flex flex-col overflow-hidden rounded-lg bg-card text-card-foreground ring-1 ring-foreground/10",
        className,
      )}
    >
      {/* Header */}
      <button
        type="button"
        className={cn(
          "flex items-center gap-1.5 px-3 py-2.5",
          hasControls && "cursor-pointer hover:bg-foreground/[0.02]",
          !hasControls && "cursor-default",
        )}
        onClick={() => hasControls && setExpanded((v) => !v)}
        disabled={!hasControls}
      >
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-foreground">
          {title}
        </span>

        {subtitle && (
          <>
            <span className="text-[9px] text-muted-foreground">&middot;</span>
            <span className="font-mono text-[9px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              {subtitle}
            </span>
          </>
        )}

        <span className="flex-1" />

        {hasControls && (
          <svg
            width="8"
            height="8"
            viewBox="0 0 8 8"
            fill="none"
            className={cn(
              "shrink-0 text-muted-foreground transition-transform duration-200",
              expanded && "rotate-90",
            )}
          >
            <path
              d="M2.5 1L5.5 4L2.5 7"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* Preview (always visible) */}
      <div className="px-3 pb-3">{children}</div>

      {/* Controls (collapsible) */}
      {hasControls && expanded && (
        <div className="border-t border-border">
          <div className="flex flex-col gap-2.5 px-3 py-3">{controls}</div>
        </div>
      )}
    </div>
  )
}

export { ExhibitCard }
export type { ExhibitCardProps }
