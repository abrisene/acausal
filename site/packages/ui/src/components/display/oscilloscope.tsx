"use client"

import { useRef, useEffect, useCallback } from "react"
import { cn } from "@workspace/ui/lib/utils"

const colorConfig = {
  green: {
    trace: "#33ff66",
    glow: "rgba(51, 255, 102, 0.3)",
    grid: "rgba(51, 255, 102, 0.1)",
  },
  amber: {
    trace: "#ffaa33",
    glow: "rgba(255, 170, 51, 0.3)",
    grid: "rgba(255, 170, 51, 0.1)",
  },
  blue: {
    trace: "#66ccff",
    glow: "rgba(102, 204, 255, 0.3)",
    grid: "rgba(102, 204, 255, 0.1)",
  },
} as const

type OscilloscopeColor = keyof typeof colorConfig

interface OscilloscopeProps {
  /** Waveform data, values 0-1 */
  data: number[]
  /** Phosphor color (default: green) */
  color?: OscilloscopeColor
  /** Display width in px (default: 200) */
  width?: number
  /** Display height in px (default: 120) */
  height?: number
  /** Show grid divisions (default: true) */
  showGrid?: boolean
  className?: string
}

const GRID_X = 5
const GRID_Y = 4
const BEZEL = 6
const CRT_BG = "#050808"
const SCANLINE_SPACING = 2

function Oscilloscope({
  data,
  color = "green",
  width = 200,
  height = 120,
  showGrid = true,
  className,
}: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const colors = colorConfig[color]

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, dpr: number) => {
      const w = width * dpr
      const h = height * dpr
      const b = BEZEL * dpr
      const screenX = b
      const screenY = b
      const screenW = w - b * 2
      const screenH = h - b * 2

      ctx.clearRect(0, 0, w, h)

      // CRT background
      ctx.fillStyle = CRT_BG
      ctx.fillRect(screenX, screenY, screenW, screenH)

      // Corner vignette -- radial darkening
      const vignetteGrad = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(screenW, screenH) * 0.3,
        w / 2,
        h / 2,
        Math.max(screenW, screenH) * 0.6,
      )
      vignetteGrad.addColorStop(0, "transparent")
      vignetteGrad.addColorStop(1, "rgba(0, 0, 0, 0.3)")
      ctx.save()
      ctx.beginPath()
      ctx.rect(screenX, screenY, screenW, screenH)
      ctx.clip()
      ctx.fillStyle = vignetteGrad
      ctx.fillRect(
        screenX - screenW * 0.3,
        screenY - screenH * 0.3,
        screenW * 1.6,
        screenH * 1.6,
      )
      ctx.restore()

      // Grid
      if (showGrid) {
        ctx.strokeStyle = colors.grid
        ctx.lineWidth = 0.5 * dpr
        for (let i = 0; i <= GRID_X; i++) {
          const x = screenX + (screenW * i) / GRID_X
          ctx.beginPath()
          ctx.moveTo(x, screenY)
          ctx.lineTo(x, screenY + screenH)
          ctx.stroke()
        }
        for (let i = 0; i <= GRID_Y; i++) {
          const y = screenY + (screenH * i) / GRID_Y
          ctx.beginPath()
          ctx.moveTo(screenX, y)
          ctx.lineTo(screenX + screenW, y)
          ctx.stroke()
        }
      }

      // Trace
      if (data.length > 1) {
        ctx.beginPath()
        for (let i = 0; i < data.length; i++) {
          const x = screenX + (screenW * i) / (data.length - 1)
          const clamped = Math.max(0, Math.min(1, data[i]))
          const y = screenY + screenH - clamped * screenH

          if (i === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        }

        // Bloom layer -- wider, semi-transparent
        ctx.strokeStyle = colors.glow
        ctx.lineWidth = 4 * dpr
        ctx.lineJoin = "round"
        ctx.lineCap = "round"
        ctx.stroke()

        // Crisp trace
        ctx.strokeStyle = colors.trace
        ctx.lineWidth = 1.5 * dpr
        ctx.stroke()
      }

      // Scanlines -- CRT effect
      ctx.strokeStyle = "rgba(0, 0, 0, 0.05)"
      ctx.lineWidth = 0.5 * dpr
      for (
        let y = screenY;
        y <= screenY + screenH;
        y += SCANLINE_SPACING * dpr
      ) {
        ctx.beginPath()
        ctx.moveTo(screenX, y)
        ctx.lineTo(screenX + screenW, y)
        ctx.stroke()
      }
    },
    [data, colors, width, height, showGrid],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    draw(ctx, dpr)
  }, [draw, width, height])

  return (
    <div
      data-slot="oscilloscope"
      className={cn(
        "inline-block rounded-md border border-border bg-card",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        style={{ width, height }}
      />
    </div>
  )
}

export { Oscilloscope }
export type { OscilloscopeProps, OscilloscopeColor }
