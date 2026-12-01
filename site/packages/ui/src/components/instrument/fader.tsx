"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"
import {
  useThemeColors,
  resolveCanvasColor,
} from "@workspace/ui/hooks/use-theme-colors"

export interface FaderProps {
  /** Display label below the fader */
  label: string
  /** Normalized value 0-1 */
  value: number
  /** Called with new value on drag */
  onChange: (value: number) => void
  /** Track width in pixels (default 28) */
  width?: number
  /** Track height in pixels (default 120) */
  height?: number
  /** Override accent color (CSS color string) */
  tint?: string
  className?: string
}

const TICKS = [0, 0.25, 0.5, 0.75, 1.0]
const CAP_H = 8

export function Fader({
  label,
  value,
  onChange,
  width = 28,
  height = 120,
  tint,
  className,
}: FaderProps) {
  const trackRef = React.useRef<HTMLDivElement>(null)
  const tc = useThemeColors()

  const accentColor = tint ? resolveCanvasColor(tint) : tc.primary

  const capY = height * (1 - value) - CAP_H / 2
  const clampedCapY = Math.max(-CAP_H / 2, Math.min(height - CAP_H / 2, capY))
  const fillH = Math.max(0, height * value)

  const updateFromPointer = React.useCallback(
    (clientY: number) => {
      const track = trackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()
      const fraction = 1 - (clientY - rect.top) / rect.height
      onChange(Math.max(0, Math.min(1, fraction)))
    },
    [onChange],
  )

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault()
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      updateFromPointer(e.clientY)
    },
    [updateFromPointer],
  )

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent) => {
      if (e.buttons === 0) return
      updateFromPointer(e.clientY)
    },
    [updateFromPointer],
  )

  return (
    <div
      data-slot="fader"
      className={cn("inline-flex flex-col items-center gap-1", className)}
    >
      <div
        ref={trackRef}
        className="relative touch-none cursor-ns-resize"
        style={{ width, height }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
      >
        {/* Track groove */}
        <div
          className="absolute rounded-sm bg-muted"
          style={{
            width: 4,
            height,
            left: (width - 4) / 2,
            top: 0,
          }}
        />

        {/* Fill below cap */}
        <div
          className="absolute rounded-sm"
          style={{
            width: 4,
            height: fillH,
            left: (width - 4) / 2,
            bottom: 0,
            backgroundColor: accentColor,
            opacity: 0.2,
          }}
        />

        {/* Scale ticks */}
        {TICKS.map((tick) => {
          const y = height * (1 - tick)
          return (
            <div
              key={tick}
              className="absolute bg-border"
              style={{
                width: 6,
                height: 0.5,
                left: (width - 4) / 2 - 3,
                top: y,
              }}
            />
          )
        })}

        {/* Cap / thumb */}
        <div
          className="absolute rounded-sm transition-colors"
          style={{
            width,
            height: CAP_H,
            top: clampedCapY,
            left: 0,
            backgroundColor: tc.foreground,
          }}
        />
      </div>

      <span className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground leading-none">
        {label}
      </span>
      <span className="font-mono text-[9px] tabular-nums text-foreground">
        {value.toFixed(2)}
      </span>
    </div>
  )
}
