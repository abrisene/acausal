"use client"

import { useMemo } from "react"
import { cn } from "@workspace/ui/lib/utils"

const backlightConfig = {
  green: {
    bg: "#0a2a0a",
    text: "#33ff66",
    ghost: "rgba(51, 255, 102, 0.08)",
    glow: "rgba(51, 255, 102, 0.4)",
  },
  blue: {
    bg: "#0a1428",
    text: "#66ccff",
    ghost: "rgba(102, 204, 255, 0.08)",
    glow: "rgba(102, 204, 255, 0.4)",
  },
  amber: {
    bg: "#281a08",
    text: "#ffaa33",
    ghost: "rgba(255, 170, 51, 0.08)",
    glow: "rgba(255, 170, 51, 0.4)",
  },
  white: {
    bg: "#1a1a1e",
    text: "#d8dce0",
    ghost: "rgba(216, 220, 224, 0.08)",
    glow: "rgba(216, 220, 224, 0.4)",
  },
} as const

type LCDBacklight = keyof typeof backlightConfig

interface LCDDisplayProps {
  /** Text to display. Use \n for multiple rows. */
  value: string
  /** Number of character columns (default: 16) */
  columns?: number
  /** Number of rows (default: 2) */
  rows?: number
  /** Backlight color (default: green) */
  backlight?: LCDBacklight
  /** Font size in px (default: 14) */
  fontSize?: number
  className?: string
}

function LCDDisplay({
  value,
  columns = 16,
  rows = 2,
  backlight = "green",
  fontSize = 14,
  className,
}: LCDDisplayProps) {
  const colors = backlightConfig[backlight]
  const charWidth = fontSize * 0.62
  const charHeight = fontSize * 1.4

  const gridLines = useMemo(() => {
    const lines = value.split("\n")
    const result: string[] = []
    for (let i = 0; i < rows; i++) {
      if (i < lines.length) {
        const line = lines[i]
        if (line.length >= columns) {
          result.push(line.slice(0, columns))
        } else {
          result.push(line + " ".repeat(columns - line.length))
        }
      } else {
        result.push(" ".repeat(columns))
      }
    }
    return result
  }, [value, columns, rows])

  const innerWidth = charWidth * columns
  const innerHeight = charHeight * rows
  const padH = 10
  const padV = 8

  return (
    <div
      data-slot="lcd-display"
      className={cn(
        "inline-block rounded-md border border-border bg-card",
        className,
      )}
      style={
        {
          "--lcd-bg": colors.bg,
          "--lcd-text": colors.text,
          "--lcd-ghost": colors.ghost,
          "--lcd-glow": colors.glow,
        } as React.CSSProperties
      }
    >
      <div
        className="relative overflow-hidden rounded-sm"
        style={{
          width: innerWidth + padH * 2,
          height: innerHeight + padV * 2,
          padding: `${padV}px ${padH}px`,
          backgroundColor: "var(--lcd-bg)",
        }}
      >
        {/* Scanline overlay */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 1px, rgba(0,0,0,0.12) 1px, rgba(0,0,0,0.12) 2px)",
          }}
        />

        {/* Character grid */}
        {gridLines.map((line, row) => (
          <div key={row} className="flex" style={{ height: charHeight }}>
            {Array.from(line).map((char, col) => (
              <div
                key={col}
                className="relative flex items-center justify-center font-mono font-bold"
                style={{
                  width: charWidth,
                  height: charHeight,
                  fontSize,
                }}
              >
                {/* Ghost cell — always visible */}
                <div
                  className="absolute rounded-[1px]"
                  style={{
                    inset: `2px 1px`,
                    backgroundColor: "var(--lcd-ghost)",
                  }}
                />

                {/* Active character */}
                {char !== " " && (
                  <span
                    className="relative z-10"
                    style={{
                      color: "var(--lcd-text)",
                      textShadow: `0 0 3px var(--lcd-glow), 0 0 6px var(--lcd-glow)`,
                    }}
                  >
                    {char}
                  </span>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export { LCDDisplay }
export type { LCDDisplayProps, LCDBacklight }
