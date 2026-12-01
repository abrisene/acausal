"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"
import {
  useThemeColors,
  resolveCanvasColor,
} from "@workspace/ui/hooks/use-theme-colors"

export interface KnobProps {
  /** Display label below the knob */
  label: string
  /** Normalized value 0-1 */
  value: number
  /** Called with new value on drag */
  onChange: (value: number) => void
  /** Diameter in pixels (default 48) */
  size?: number
  /** Override accent color (CSS color string) */
  tint?: string
  className?: string
}

const START_DEG = 135
const SWEEP_DEG = 270

function angleDeg(v: number): number {
  return START_DEG + v * SWEEP_DEG
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function Knob({
  label,
  value,
  onChange,
  size = 48,
  tint,
  className,
}: KnobProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const dragRef = React.useRef<{ startY: number; startValue: number } | null>(
    null,
  )
  const tc = useThemeColors()

  const accentColor = tint ? resolveCanvasColor(tint) : tc.primary
  const borderColor = tc.border
  const fgColor = tc.foreground
  const surfaceColor = tc.muted

  // Draw knob
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = size
    const h = size
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`

    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    const cx = w / 2
    const cy = h / 2
    const radius = Math.min(w, h) / 2 - 3

    // Outer ring
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.strokeStyle = borderColor
    ctx.lineWidth = 2
    ctx.stroke()

    // Fill arc proportional to value
    if (value > 0.005) {
      const startRad = degToRad(START_DEG)
      const endRad = degToRad(angleDeg(value))
      ctx.beginPath()
      ctx.arc(cx, cy, radius, startRad, endRad)
      ctx.strokeStyle = accentColor
      ctx.lineWidth = 2
      ctx.stroke()
    }

    // Indicator line
    const indicatorRad = degToRad(angleDeg(value))
    const innerRadius = radius * 0.3
    const lineStartX = cx + innerRadius * Math.cos(indicatorRad)
    const lineStartY = cy + innerRadius * Math.sin(indicatorRad)
    const lineEndX = cx + (radius - 2) * Math.cos(indicatorRad)
    const lineEndY = cy + (radius - 2) * Math.sin(indicatorRad)
    ctx.beginPath()
    ctx.moveTo(lineStartX, lineStartY)
    ctx.lineTo(lineEndX, lineEndY)
    ctx.strokeStyle = accentColor
    ctx.lineWidth = 2
    ctx.stroke()

    // Center dot
    const dotR = 3
    ctx.beginPath()
    ctx.arc(cx, cy, dotR, 0, Math.PI * 2)
    ctx.fillStyle = surfaceColor
    ctx.fill()
  }, [value, size, accentColor, borderColor, surfaceColor])

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault()
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      dragRef.current = { startY: e.clientY, startValue: value }
    },
    [value],
  )

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent) => {
      if (!dragRef.current) return
      // Vertical drag: up = increase, ~200px for full range
      const delta = -(e.clientY - dragRef.current.startY) / 200
      const next = Math.max(0, Math.min(1, dragRef.current.startValue + delta))
      onChange(next)
    },
    [onChange],
  )

  const handlePointerUp = React.useCallback(() => {
    dragRef.current = null
  }, [])

  return (
    <div
      data-slot="knob"
      className={cn("inline-flex flex-col items-center gap-1", className)}
    >
      <canvas
        ref={canvasRef}
        className="cursor-ns-resize touch-none"
        style={{ width: size, height: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      <span className="font-mono text-[9px] tabular-nums text-foreground">
        {value.toFixed(2)}
      </span>
      <span className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground leading-none">
        {label}
      </span>
    </div>
  )
}
