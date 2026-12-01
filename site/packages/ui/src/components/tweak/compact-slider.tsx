"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

interface CompactSliderProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  format?: (value: number) => string
  axis?: "horizontal" | "vertical"
  className?: string
}

function CompactSlider({
  value,
  onChange,
  min = 0,
  max = 1,
  step,
  label,
  format = (v) => v.toFixed(2),
  axis = "horizontal",
  className,
}: CompactSliderProps) {
  const [isDragging, setIsDragging] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const normalized = React.useMemo(() => {
    const span = max - min
    if (span <= 0) return 0
    return (value - min) / span
  }, [value, min, max])

  const snap = React.useCallback(
    (v: number) => {
      if (step && step > 0) return Math.round(v / step) * step
      return v
    },
    [step],
  )

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault()
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      setIsDragging(true)
      updateValue(e.nativeEvent)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [min, max, step],
  )

  const updateValue = React.useCallback(
    (e: PointerEvent | MouseEvent) => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()

      if (axis === "horizontal") {
        const fraction = (e.clientX - rect.left) / rect.width
        const clamped = Math.max(0, Math.min(1, fraction))
        const newValue = Math.max(min, Math.min(max, snap(min + clamped * (max - min))))
        onChange(newValue)
      } else {
        // Vertical: bottom = 0, top = 1
        const fraction = 1 - (e.clientY - rect.top) / rect.height
        const clamped = Math.max(0, Math.min(1, fraction))
        const newValue = Math.max(min, Math.min(max, snap(min + clamped * (max - min))))
        onChange(newValue)
      }
    },
    [axis, min, max, snap, onChange],
  )

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return
      updateValue(e.nativeEvent)
    },
    [isDragging, updateValue],
  )

  const handlePointerUp = React.useCallback(() => {
    setIsDragging(false)
  }, [])

  if (axis === "vertical") {
    return (
      <div
        ref={containerRef}
        data-slot="compact-slider"
        className={cn(
          "relative cursor-ns-resize select-none overflow-hidden rounded-sm border border-border bg-card",
          className,
        )}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Fill from bottom */}
        <div
          className="absolute inset-x-0 bottom-0 rounded-sm bg-primary/25"
          style={{ height: `${normalized * 100}%` }}
        />

        {/* Fill edge */}
        {normalized > 0.005 && (
          <div
            className={cn(
              "absolute inset-x-0 h-[1.5px]",
              isDragging ? "bg-primary/80" : "bg-primary/60",
            )}
            style={{ bottom: `${normalized * 100}%` }}
          />
        )}

        {/* Value + label */}
        <div className="relative flex h-full flex-col items-center justify-between py-1">
          <span className="font-mono text-[8px] font-medium tabular-nums text-foreground">
            {format(value)}
          </span>
          <span className="truncate font-mono text-[7px] font-medium text-muted-foreground">
            {label}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      data-slot="compact-slider"
      className={cn(
        "relative h-5 cursor-ew-resize select-none overflow-hidden rounded-sm border border-border bg-card",
        className,
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Fill */}
      <div
        className="absolute inset-y-0 left-0 rounded-sm bg-primary/25"
        style={{ width: `${normalized * 100}%` }}
      />

      {/* Fill edge */}
      {normalized > 0.005 && (
        <div
          className={cn(
            "absolute inset-y-0 w-[1.5px]",
            isDragging ? "bg-primary/80" : "bg-primary/60",
          )}
          style={{ left: `${normalized * 100}%` }}
        />
      )}

      {/* Label + value overlay */}
      <div className="relative flex h-full items-center justify-between px-1.5">
        {label && (
          <span className="font-mono text-[9px] font-medium text-muted-foreground">
            {label}
          </span>
        )}
        <span className="ml-auto font-mono text-[9px] font-medium tabular-nums text-foreground">
          {format(value)}
        </span>
      </div>
    </div>
  )
}

export { CompactSlider }
export type { CompactSliderProps }
