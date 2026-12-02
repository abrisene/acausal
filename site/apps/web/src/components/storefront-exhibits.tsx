import { useEffect, useMemo, useRef, useState } from "react"
import {
  CheckIcon,
  Code2Icon,
  CompassIcon,
  CopyIcon,
  DicesIcon,
  FlameIcon,
  MoveIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  SparklesIcon,
  WrenchIcon,
} from "lucide-react"
import { Button } from "@workspace/ui/components/sigil-button"
import { Chip, ChipGroup, ChipGroupItem } from "@workspace/ui/components/chip"
import { Slider } from "@workspace/ui/components/slider"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"
import { ensureEngine, type AcausalEngine } from "@/lib/engine"
import { ENCOUNTER_MODEL } from "@/components/live-workbench"
import type {
  DistributionSpec,
  ModelDescription,
  NetworkRepair,
  NetworkSolution,
  NetworkSpec,
} from "acausal"

function useAcausalEngine() {
  const [engine, setEngine] = useState<AcausalEngine | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    ensureEngine()
      .then(setEngine)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
  }, [])
  return { engine, error }
}

function formatPct(p: number): string {
  return `${(p * 100).toFixed(1)}%`
}

function CodeDrawer({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="relative border-t border-border bg-muted/25 p-4">
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(code)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
        className="absolute top-3 right-3 inline-flex items-center gap-1 rounded border border-border bg-background/80 px-2 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
      >
        {copied ? <CheckIcon className="size-3 text-success-text" /> : <CopyIcon className="size-3" />}
        {copied ? "copied" : "copy"}
      </button>
      <pre className="overflow-x-auto pr-16 font-mono text-[11.5px] leading-relaxed text-foreground/90">
        <code>{code}</code>
      </pre>
    </div>
  )
}

// ─── 1. HERO: High-DPI Shaded-Relief Cartography (Stateless Counter + Markov) ─

type MapPalette = "archipelago" | "mars" | "thermal"

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

const COUNTER_UNIT_SCALE = 1 / 16777216 // counterUnit returns top 24 bits in [0, 2^24)

function u32(n: number): number {
  return Math.trunc(n) >>> 0
}

function unit01(engine: AcausalEngine, seed: number, keys: readonly number[]): number {
  return engine.counterUnit(u32(seed), keys.map(u32)) * COUNTER_UNIT_SCALE
}

// Fast lattice-cached octave sampling: calls WASM counterUnit ONLY on unique integer corners!
function buildOctaveGrid(
  engine: AcausalEngine,
  seed: number,
  layer: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  freq: number,
) {
  const gx0 = Math.floor(x0 * freq) - 1
  const gy0 = Math.floor(y0 * freq) - 1
  const gx1 = Math.floor(x1 * freq) + 2
  const gy1 = Math.floor(y1 * freq) + 2
  const w = gx1 - gx0 + 1
  const h = gy1 - gy0 + 1
  const grid = new Float32Array(w * h)
  const s = u32(seed)
  const l = u32(layer)
  for (let iy = 0; iy < h; iy++) {
    const wy = u32(gy0 + iy)
    const row = iy * w
    for (let ix = 0; ix < w; ix++) {
      grid[row + ix] = engine.counterUnit(s, [u32(gx0 + ix), wy, l]) * COUNTER_UNIT_SCALE
    }
  }
  return {
    sample(x: number, y: number): number {
      const sx = x * freq
      const sy = y * freq
      const ix = Math.floor(sx)
      const iy = Math.floor(sy)
      const fx = smoothstep(sx - ix)
      const fy = smoothstep(sy - iy)
      const lx = ix - gx0
      const ly = iy - gy0
      const r0 = ly * w + lx
      const r1 = r0 + w
      const top = grid[r0]! + (grid[r0 + 1]! - grid[r0]!) * fx
      const bot = grid[r1]! + (grid[r1 + 1]! - grid[r1]!) * fx
      return top + (bot - top) * fy
    },
  }
}

function sampleElevationSingle(engine: AcausalEngine, seed: number, wx: number, wy: number): number {
  const sampleOct = (freq: number, layer: number) => {
    const sx = wx * freq
    const sy = wy * freq
    const ix = Math.floor(sx)
    const iy = Math.floor(sy)
    const fx = smoothstep(sx - ix)
    const fy = smoothstep(sy - iy)
    const v00 = unit01(engine, seed, [ix, iy, layer])
    const v10 = unit01(engine, seed, [ix + 1, iy, layer])
    const v01 = unit01(engine, seed, [ix, iy + 1, layer])
    const v11 = unit01(engine, seed, [ix + 1, iy + 1, layer])
    return v00 + (v10 - v00) * fx + (v01 + (v11 - v01) * fx - (v00 + (v10 - v00) * fx)) * fy
  }
  return sampleOct(0.08, 1) * 0.56 + sampleOct(0.18, 2) * 0.29 + sampleOct(0.38, 3) * 0.15
}

function colorForRelief(
  h: number,
  m: number,
  shade: number,
  palette: MapPalette,
): [number, number, number] {
  const isShore = Math.abs(h - 0.468) < 0.0085
  const contour = Math.abs(((h * 14) % 1) - 0.5) > 0.465 ? 0.9 : 1.0
  const light = h > 0.468 ? 0.72 + shade * 0.44 : 0.92 + shade * 0.12

  let rgb: [number, number, number]
  if (palette === "mars") {
    if (h < 0.34) rgb = [54, 29, 25]
    else if (h < 0.47) rgb = [102, 52, 38]
    else if (h < 0.62) rgb = [164, 86, 56]
    else if (h < 0.74) rgb = [212, 134, 88]
    else rgb = [244, 212, 182]
  } else if (palette === "thermal") {
    if (h < 0.32) rgb = [18, 24, 62]
    else if (h < 0.47) rgb = [58, 38, 124]
    else if (h < 0.62) rgb = [164, 52, 114]
    else if (h < 0.74) rgb = [238, 124, 58]
    else rgb = [254, 232, 138]
  } else {
    if (isShore) {
      return [38, 52, 60]
    }
    if (h < 0.31) rgb = [15, 40, 66]
    else if (h < 0.4) rgb = [22, 66, 98]
    else if (h < 0.468) rgb = [40, 108, 132]
    else if (h < 0.502) rgb = [214, 194, 148]
    else if (h < 0.625) rgb = m > 0.5 ? [52, 108, 72] : [88, 126, 72]
    else if (h < 0.73) rgb = [108, 102, 94]
    else rgb = [236, 240, 246]
  }

  return [
    Math.min(255, Math.max(0, Math.round(rgb[0] * contour * light))),
    Math.min(255, Math.max(0, Math.round(rgb[1] * contour * light))),
    Math.min(255, Math.max(0, Math.round(rgb[2] * contour * light))),
  ]
}

const TOWN_PREFIXES = ["Vael", "Kald", "Caer", "Sol", "Nord", "Bram", "Oakh", "Dun", "Tor", "Mire", "Aethel", "Grey"]
const TOWN_SUFFIXES = ["haven", "vik", "ford", "wyn", "hold", "mere", "crest", "port", "stead", "watch", "fell", "mouth"]

function deterministicTownName(word: number): string {
  const a = TOWN_PREFIXES[(word >>> 0) % TOWN_PREFIXES.length]!
  const b = TOWN_SUFFIXES[(word >>> 8) % TOWN_SUFFIXES.length]!
  return `${a}${b}`
}

const BOOKMARKS = [
  { label: "Spawn (0, 0)", x: 0, y: 0 },
  { label: "Far Reach (10000, -4000)", x: 10000, y: -4000 },
  { label: "Antipode (-42000, 99000)", x: -42000, y: 99000 },
] as const

export function InfiniteArchipelagoHero() {
  const { engine, error } = useAcausalEngine()
  const [seed, setSeed] = useState(42)
  const [palette, setPalette] = useState<MapPalette>("archipelago")
  const [origin, setOrigin] = useState({ x: 0, y: 0 })
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const [renderMs, setRenderMs] = useState<number | null>(null)
  const [showCode, setShowCode] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  })

  // Crisp shaded-relief supersampled grid (fast because integer lattice corners are cached per frame!)
  const GRID_W = 320
  const GRID_H = 136
  const WORLD_SPAN_X = 60
  const WORLD_SPAN_Y = 25.5

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !engine) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const t0 = performance.now()

    const x0 = origin.x
    const y0 = origin.y
    const x1 = origin.x + WORLD_SPAN_X
    const y1 = origin.y + WORLD_SPAN_Y

    const o1 = buildOctaveGrid(engine, seed, 1, x0, y0, x1, y1, 0.08)
    const o2 = buildOctaveGrid(engine, seed, 2, x0, y0, x1, y1, 0.18)
    const o3 = buildOctaveGrid(engine, seed, 3, x0, y0, x1, y1, 0.38)
    const mo = buildOctaveGrid(engine, seed, 7, x0, y0, x1, y1, 0.1)

    const heights = new Float32Array(GRID_W * GRID_H)
    const moist = new Float32Array(GRID_W * GRID_H)
    const dxW = WORLD_SPAN_X / GRID_W
    const dyW = WORLD_SPAN_Y / GRID_H

    for (let py = 0; py < GRID_H; py++) {
      const wy = y0 + py * dyW
      const row = py * GRID_W
      for (let px = 0; px < GRID_W; px++) {
        const wx = x0 + px * dxW
        heights[row + px] = o1.sample(wx, wy) * 0.56 + o2.sample(wx, wy) * 0.29 + o3.sample(wx, wy) * 0.15
        moist[row + px] = mo.sample(wx, wy)
      }
    }

    const img = ctx.createImageData(GRID_W, GRID_H)
    for (let py = 0; py < GRID_H; py++) {
      const row = py * GRID_W
      const pyUp = Math.max(0, py - 1) * GRID_W
      const pyDn = Math.min(GRID_H - 1, py + 1) * GRID_W
      for (let px = 0; px < GRID_W; px++) {
        const h = heights[row + px]!
        const m = moist[row + px]!
        // Directional NW hillshading from finite-difference terrain gradient
        const hL = heights[row + Math.max(0, px - 1)]!
        const hR = heights[row + Math.min(GRID_W - 1, px + 1)]!
        const hU = heights[pyUp + px]!
        const hD = heights[pyDn + px]!
        const gx = (hR - hL) * 14
        const gy = (hD - hU) * 14
        const shade = Math.max(0, Math.min(1, 0.55 - gx * 0.65 - gy * 0.65))
        const [r, g, b] = colorForRelief(h, m, shade, palette)
        const idx = (row + px) * 4
        img.data[idx] = r
        img.data[idx + 1] = g
        img.data[idx + 2] = b
        img.data[idx + 3] = 255
      }
    }

    // Stateless settlements placed on integer sector cells with deterministic coordinates & names
    const towns: Array<{ wx: number; wy: number; name: string }> = []
    const sx0 = Math.floor(x0 / 6)
    const sx1 = Math.ceil(x1 / 6)
    const sy0 = Math.floor(y0 / 6)
    const sy1 = Math.ceil(y1 / 6)
    for (let sy = sy0; sy <= sy1; sy++) {
      for (let sx = sx0; sx <= sx1; sx++) {
        const roll = unit01(engine, seed, [sx, sy, 99])
        if (roll > 0.72) {
          const wx = sx * 6 + 1.2 + unit01(engine, seed, [sx, sy, 101]) * 3.6
          const wy = sy * 6 + 1.2 + unit01(engine, seed, [sx, sy, 102]) * 3.6
          if (wx > x0 + 2 && wx < x1 - 4 && wy > y0 + 1.5 && wy < y1 - 1.5) {
            const h = o1.sample(wx, wy) * 0.56 + o2.sample(wx, wy) * 0.29 + o3.sample(wx, wy) * 0.15
            if (h > 0.49 && h < 0.71) {
              const word = engine.counterWord(u32(seed), [u32(sx), u32(sy), 103])
              towns.push({ wx, wy, name: deterministicTownName(word) })
            }
          }
        }
      }
    }

    const off = document.createElement("canvas")
    off.width = GRID_W
    off.height = GRID_H
    const offCtx = off.getContext("2d")
    if (!offCtx) return
    offCtx.putImageData(img, 0, 0)

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const rect = canvas.getBoundingClientRect()
    const cw = Math.max(320, Math.round(rect.width * dpr))
    const ch = Math.max(180, Math.round(rect.height * dpr))
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    }
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(off, 0, 0, cw, ch)

    // Subtle cartographic graticule
    ctx.strokeStyle = "rgba(255,255,255,0.07)"
    ctx.lineWidth = dpr
    for (let i = 1; i < 8; i++) {
      const gx = (cw * i) / 8
      ctx.beginPath()
      ctx.moveTo(gx, 0)
      ctx.lineTo(gx, ch)
      ctx.stroke()
    }
    for (let i = 1; i < 4; i++) {
      const gy = (ch * i) / 4
      ctx.beginPath()
      ctx.moveTo(0, gy)
      ctx.lineTo(cw, gy)
      ctx.stroke()
    }

    // Draw deterministic landmarks with cartographic labels
    ctx.font = `${Math.round(10.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`
    ctx.textBaseline = "middle"
    for (const t of towns.slice(0, 7)) {
      const bx = ((t.wx - x0) / WORLD_SPAN_X) * cw
      const by = ((t.wy - y0) / WORLD_SPAN_Y) * ch
      ctx.beginPath()
      ctx.arc(bx, by, 5 * dpr, 0, Math.PI * 2)
      ctx.fillStyle = "rgba(251, 191, 36, 0.28)"
      ctx.fill()
      ctx.beginPath()
      ctx.arc(bx, by, 2.4 * dpr, 0, Math.PI * 2)
      ctx.fillStyle = "#fde68a"
      ctx.fill()

      const tw = ctx.measureText(t.name).width
      ctx.fillStyle = "rgba(9, 12, 18, 0.72)"
      ctx.fillRect(bx + 6 * dpr, by - 7.5 * dpr, tw + 8 * dpr, 15 * dpr)
      ctx.fillStyle = "#f8fafc"
      ctx.fillText(t.name, bx + 10 * dpr, by + 0.5 * dpr)
    }

    setRenderMs(performance.now() - t0)
  }, [engine, seed, palette, origin])

  const inspectPos = cursor ?? { x: Math.round(origin.x + 28), y: Math.round(origin.y + 12) }
  const inspected = useMemo(() => {
    if (!engine) return null
    const word = engine.counterWord(u32(seed), [u32(inspectPos.x), u32(inspectPos.y), 1])
    const elev = sampleElevationSingle(engine, seed, inspectPos.x, inspectPos.y)
    return {
      hex: `0x${(word >>> 0).toString(16).padStart(8, "0")}`,
      elev,
    }
  }, [engine, seed, inspectPos.x, inspectPos.y])

  const codeSnippet = `import { init, counterUnit, counterWord } from "acausal"

await init()
// Stateless O(1) coordinate lookup — no sequential RNG state to step or save:
const h = counterUnit(${seed}, [${inspectPos.x} >>> 0, ${inspectPos.y} >>> 0, 1]) / 16777216
const hash = counterWord(${seed}, [${inspectPos.x} >>> 0, ${inspectPos.y} >>> 0, 1]) // ${inspected?.hex ?? "0x..."}`

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <ChipGroup
            aria-label="Terrain palette"
            size="xs"
            value={[palette]}
            onValueChange={(v) => v[0] && setPalette(v[0] as MapPalette)}
          >
            <ChipGroupItem value="archipelago">shaded relief</ChipGroupItem>
            <ChipGroupItem value="mars">mars topo</ChipGroupItem>
            <ChipGroupItem value="thermal">elevation heat</ChipGroupItem>
          </ChipGroup>
          <span className="hidden font-mono text-[11px] text-muted-foreground md:inline-flex md:items-center md:gap-1">
            <MoveIcon className="size-3 text-primary" />
            drag to stream — zero stored world state
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {BOOKMARKS.map((bm) => {
            const active = Math.abs(origin.x - bm.x) < 2 && Math.abs(origin.y - bm.y) < 2
            return (
              <Button
                key={bm.label}
                size="xs"
                variant={active ? "default" : "outline"}
                onClick={() => setOrigin({ x: bm.x, y: bm.y })}
              >
                <CompassIcon className="size-3" />
                {bm.label}
              </Button>
            )
          })}
          <Button size="xs" variant="outline" onClick={() => setSeed((s) => s + 1)}>
            <DicesIcon className="size-3" />
            seed {seed}
          </Button>
          <Button size="xs" variant={showCode ? "default" : "ghost"} onClick={() => setShowCode((v) => !v)}>
            <Code2Icon className="size-3" />
            code
          </Button>
        </div>
      </div>

      <div className="relative bg-background">
        {error ? (
          <p className="py-24 text-center font-mono text-xs text-destructive">WASM error: {error}</p>
        ) : (
          <canvas
            ref={canvasRef}
            className="block h-[270px] w-full cursor-grab active:cursor-grabbing sm:h-[330px]"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              dragRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origX: origin.x,
                origY: origin.y,
              }
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              const nx = (e.clientX - rect.left) / Math.max(1, rect.width)
              const ny = (e.clientY - rect.top) / Math.max(1, rect.height)
              setCursor({
                x: Math.round(origin.x + nx * WORLD_SPAN_X),
                y: Math.round(origin.y + ny * WORLD_SPAN_Y),
              })
              if (!dragRef.current.active) return
              const dx = ((e.clientX - dragRef.current.startX) / Math.max(1, rect.width)) * WORLD_SPAN_X
              const dy = ((e.clientY - dragRef.current.startY) / Math.max(1, rect.height)) * WORLD_SPAN_Y
              setOrigin({
                x: dragRef.current.origX - dx,
                y: dragRef.current.origY - dy,
              })
            }}
            onPointerUp={(e) => {
              dragRef.current.active = false
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId)
              }
            }}
          />
        )}

        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded border border-border/70 bg-background/85 px-2 py-0.5 font-mono text-[10.5px] text-foreground backdrop-blur-sm">
            origin ({origin.x.toFixed(0)}, {origin.y.toFixed(0)})
          </span>
          <span className="rounded border border-border/70 bg-background/85 px-2 py-0.5 font-mono text-[10.5px] text-primary backdrop-blur-sm">
            hash {inspected?.hex ?? "0x…"} · O(1) lookup
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 px-4 py-2 font-mono text-[11px] text-muted-foreground">
        <span>
          cursor ({inspectPos.x}, {inspectPos.y}) · elev{" "}
          <strong className="tabular-nums text-foreground">{inspected ? inspected.elev.toFixed(2) : "—"}</strong>
          {renderMs != null ? (
            <>
              {" · "}
              <strong className="tabular-nums text-primary">
                {(GRID_W * GRID_H).toLocaleString()} shaded samples in {renderMs.toFixed(1)} ms
              </strong>
            </>
          ) : null}
        </span>
        <span>jump to (-42000, 99000) and back to (0, 0) — identical ridges &amp; towns without saving a single byte</span>
      </div>

      {showCode ? <CodeDrawer code={codeSnippet} /> : null}
    </div>
  )
}

// ─── 2. EXACT BACKWARD CAUSAL INFERENCE & EXPLAINING AWAY (Model) ────────────

const MYSTERY_MODEL: ModelDescription = {
  variables: [
    { id: "culprit", domain: ["alchemist", "captain", "archivist"] },
    { id: "motive", domain: ["debt", "vendetta", "coverup"] },
    { id: "method", domain: ["poison", "blade", "forged_seal"] },
    { id: "clue", domain: ["vial_shards", "muddy_boots", "wax_stamp"] },
  ],
  tables: [
    { target: "culprit", parents: [], rows: [{ given: {}, weights: { alchemist: 34, captain: 33, archivist: 33 } }] },
    {
      target: "motive",
      parents: ["culprit"],
      rows: [
        { given: { culprit: "alchemist" }, weights: { debt: 55, vendetta: 15, coverup: 30 } },
        { given: { culprit: "captain" }, weights: { debt: 15, vendetta: 70, coverup: 15 } },
        { given: { culprit: "archivist" }, weights: { debt: 20, vendetta: 10, coverup: 70 } },
      ],
    },
    {
      target: "method",
      parents: ["culprit"],
      rows: [
        { given: { culprit: "alchemist" }, weights: { poison: 80, blade: 5, forged_seal: 15 } },
        { given: { culprit: "captain" }, weights: { poison: 10, blade: 85, forged_seal: 5 } },
        { given: { culprit: "archivist" }, weights: { poison: 20, blade: 10, forged_seal: 70 } },
      ],
    },
    {
      target: "clue",
      parents: ["method", "motive"],
      rows: [
        { given: { method: "poison", motive: "debt" }, weights: { vial_shards: 85, muddy_boots: 10, wax_stamp: 5 } },
        { given: { method: "poison", motive: "vendetta" }, weights: { vial_shards: 75, muddy_boots: 20, wax_stamp: 5 } },
        { given: { method: "poison", motive: "coverup" }, weights: { vial_shards: 65, muddy_boots: 5, wax_stamp: 30 } },
        { given: { method: "blade", motive: "debt" }, weights: { vial_shards: 5, muddy_boots: 85, wax_stamp: 10 } },
        { given: { method: "blade", motive: "vendetta" }, weights: { vial_shards: 2, muddy_boots: 95, wax_stamp: 3 } },
        { given: { method: "blade", motive: "coverup" }, weights: { vial_shards: 5, muddy_boots: 70, wax_stamp: 25 } },
        { given: { method: "forged_seal", motive: "debt" }, weights: { vial_shards: 5, muddy_boots: 15, wax_stamp: 80 } },
        { given: { method: "forged_seal", motive: "vendetta" }, weights: { vial_shards: 5, muddy_boots: 30, wax_stamp: 65 } },
        { given: { method: "forged_seal", motive: "coverup" }, weights: { vial_shards: 3, muddy_boots: 7, wax_stamp: 90 } },
      ],
    },
  ],
}

type ScenarioKind = "encounter" | "mystery"

const SCENE_ART: Record<string, { src: string; title: string; subtitle: string }> = {
  smugglers: {
    src: "/art/scene-smugglers.webp",
    title: "Coastal Smugglers",
    subtitle: "Hooded contraband crew unloading crates along the fog-bound parapet",
  },
  patrol: {
    src: "/art/scene-patrol.webp",
    title: "Watch Patrol",
    subtitle: "Armored ridge-road scouts sweeping the pass under heraldic banners",
  },
  beasts: {
    src: "/art/scene-beasts.webp",
    title: "Marsh Stalkers",
    subtitle: "Predators shadowing the sunken stone causeway at dusk",
  },
  mystery: {
    src: "/art/scene-mystery.webp",
    title: "The Alchemist's Study",
    subtitle: "Shattered emerald vial, broken crimson seal, and rain-streaked glass",
  },
}

function topOutcome(probs: Record<string, number> | undefined, fallback: string): { key: string; prob: number } {
  if (!probs) return { key: fallback, prob: 0 }
  let bestKey = fallback
  let bestVal = -1
  for (const [k, v] of Object.entries(probs)) {
    if (v > bestVal) {
      bestVal = v
      bestKey = k
    }
  }
  return { key: bestKey, prob: Math.max(0, bestVal) }
}

export function BayesianTriageExhibit() {
  const { engine } = useAcausalEngine()
  const [scenario, setScenario] = useState<ScenarioKind>("encounter")
  const [evidence, setEvidence] = useState<Record<string, string>>({ encounter: "smugglers" })
  const [forbidStormPatrol, setForbidStormPatrol] = useState(true)
  const [seed, setSeed] = useState(42)
  const [showCode, setShowCode] = useState(false)

  function switchScenario(next: ScenarioKind) {
    setScenario(next)
    setEvidence(next === "mystery" ? { clue: "vial_shards" } : { encounter: "smugglers" })
  }

  const desc = useMemo(() => {
    if (scenario === "mystery") return MYSTERY_MODEL
    return forbidStormPatrol ? ENCOUNTER_MODEL : { ...ENCOUNTER_MODEL, constraints: [] }
  }, [scenario, forbidStormPatrol])

  const result = useMemo(() => {
    if (!engine) return null
    const model = new engine.Model(desc)
    try {
      const posteriors: Record<string, Record<string, number>> = {}
      const priors: Record<string, Record<string, number>> = {}
      for (const v of desc.variables) {
        posteriors[v.id] = model.posterior(v.id, evidence).probabilities
        priors[v.id] = model.posterior(v.id, {}).probabilities
      }
      const rng = new engine.Rng(seed)
      const samples: Array<Record<string, string>> = []
      try {
        for (let i = 0; i < 3; i++) samples.push(model.sample(rng, evidence))
      } finally {
        rng.close()
      }
      return { posteriors, priors, samples, impossible: false as const }
    } catch (e) {
      return {
        posteriors: null,
        priors: null,
        samples: [],
        impossible: true as const,
        message: e instanceof Error ? e.message : String(e),
      }
    } finally {
      model.close()
    }
  }, [engine, desc, evidence, seed])

  function toggleEvidence(variable: string, value: string) {
    setEvidence((prev) => {
      if (prev[variable] === value) {
        const next = { ...prev }
        delete next[variable]
        return next
      }
      return { ...prev, [variable]: value }
    })
  }

  const isBackward =
    (scenario === "encounter" && Boolean(evidence.encounter) && !evidence.weather) ||
    (scenario === "mystery" && Boolean(evidence.clue) && !evidence.culprit)

  const activeBeat = useMemo(() => {
    if (scenario === "mystery") {
      const culprit = topOutcome(result?.posteriors?.culprit, "alchemist")
      const priorCulprit = result?.priors?.culprit?.[culprit.key] ?? 0.33
      const method = topOutcome(result?.posteriors?.method, "poison")
      const clue = topOutcome(result?.posteriors?.clue, "vial_shards")
      return {
        artKey: "mystery",
        weather: "storm",
        badge: evidence.culprit
          ? `pinned culprit: ${evidence.culprit}`
          : `inferred suspect: ${culprit.key} (${formatPct(culprit.prob)})`,
        detail: `${method.key.replace("_", " ")} · ${clue.key.replace("_", " ")}`,
        narrative:
          Object.keys(evidence).length === 0
            ? "No clues pinned — showing baseline prior odds across all three suspects."
            : `Exact elimination shifts ${culprit.key} from ${formatPct(priorCulprit)} prior → ${formatPct(culprit.prob)} posterior.`,
      }
    }
    const enc = topOutcome(result?.posteriors?.encounter, "smugglers")
    const wx = topOutcome(result?.posteriors?.weather, "fog")
    const priorWx = result?.priors?.weather?.[wx.key] ?? 0.33
    const ter = topOutcome(result?.posteriors?.terrain, "coast")
    return {
      artKey: enc.key in SCENE_ART ? enc.key : "smugglers",
      weather: wx.key,
      badge: evidence.encounter
        ? `pinned outcome: ${evidence.encounter}`
        : `most likely: ${enc.key} (${formatPct(enc.prob)})`,
      detail: `${wx.key} (${formatPct(wx.prob)}) · ${ter.key}`,
      narrative:
        evidence.encounter
          ? `Backward inference: pinning downstream "${evidence.encounter}" pulls upstream weather "${wx.key}" from ${formatPct(priorWx)} → ${formatPct(wx.prob)}.`
          : evidence.weather
            ? `Forward prediction: pinning "${evidence.weather}" reshapes terrain and encounter odds downstream.`
            : "Unpinned prior distribution. Pin a downstream encounter to watch belief flow backward.",
    }
  }, [scenario, result, evidence])

  const sceneArt = SCENE_ART[activeBeat.artKey] ?? SCENE_ART.smugglers!

  const codeSnippet = `import { init, Model } from "acausal"

await init()
const graph = new Model(${scenario === "mystery" ? "mysteryGraph" : "encounterGraph"})
// Exact variable elimination — zero Monte Carlo rejection sampling:
const evidence = ${JSON.stringify(evidence)}
const inferred = graph.posterior("${scenario === "mystery" ? "culprit" : "weather"}", evidence)
const sample   = graph.sample(rng, evidence)`

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <ChipGroup
          aria-label="Causal scenario"
          size="xs"
          value={[scenario]}
          onValueChange={(v) => v[0] && switchScenario(v[0] as ScenarioKind)}
        >
          <ChipGroupItem value="encounter">encounter director</ChipGroupItem>
          <ChipGroupItem value="mystery">mystery clue engine</ChipGroupItem>
        </ChipGroup>

        <div className="flex flex-wrap items-center gap-1.5">
          {scenario === "encounter" ? (
            <>
              <Button size="xs" variant="outline" onClick={() => setEvidence({ encounter: "patrol" })}>
                pin patrol (kills storm!)
              </Button>
              <button
                type="button"
                onClick={() => setForbidStormPatrol((v) => !v)}
                className={cn(
                  "rounded border px-2 py-0.5 font-mono text-[10.5px] transition-colors",
                  forbidStormPatrol
                    ? "border-destructive/50 bg-destructive/10 text-destructive"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                forbid(storm+patrol): {forbidStormPatrol ? "on" : "off"}
              </button>
            </>
          ) : (
            <>
              <Button size="xs" variant="outline" onClick={() => setEvidence({ clue: "wax_stamp" })}>
                1. clue: wax stamp
              </Button>
              <Button size="xs" variant="outline" onClick={() => setEvidence({ clue: "wax_stamp", method: "forged_seal" })}>
                2. explain away (+forged seal)
              </Button>
            </>
          )}
          <Button size="xs" variant="ghost" onClick={() => setEvidence({})}>
            clear
          </Button>
          <Button size="xs" variant={showCode ? "default" : "ghost"} onClick={() => setShowCode((v) => !v)}>
            <Code2Icon className="size-3" />
            code
          </Button>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,4.8fr)_minmax(0,7.2fr)] md:items-stretch">
          {/* Scene Vignette driven by inferred state */}
          <div className="relative overflow-hidden rounded-lg border border-border/80 bg-[#0c1017] aspect-video md:aspect-auto md:min-h-[164px]">
            {Object.entries(SCENE_ART).map(([k, art]) => (
              <img
                key={k}
                src={art.src}
                alt={art.title}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
                  k === activeBeat.artKey ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
            <div
              className="pointer-events-none absolute inset-0 transition-colors duration-500"
              style={{
                background:
                  activeBeat.weather === "storm"
                    ? "linear-gradient(180deg, rgba(15,23,42,0.42) 0%, rgba(15,23,42,0.18) 55%, rgba(6,10,18,0.88) 100%)"
                    : activeBeat.weather === "fog"
                      ? "linear-gradient(180deg, rgba(148,163,184,0.22) 0%, rgba(15,23,42,0.15) 55%, rgba(6,10,18,0.86) 100%)"
                      : "linear-gradient(180deg, rgba(251,191,36,0.12) 0%, rgba(15,23,42,0.08) 55%, rgba(6,10,18,0.84) 100%)",
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                <span className="rounded bg-black/65 px-1.5 py-0.5 font-medium text-amber-200 backdrop-blur-xs">
                  {activeBeat.badge}
                </span>
                <span className="text-slate-200/85">{activeBeat.detail}</span>
              </div>
              <div className="mt-1 truncate text-[11px] font-medium text-white/95">
                {sceneArt.title}
              </div>
            </div>
          </div>

          {/* Causal DAG with explicit Forward / Backward belief-flow indicator */}
          <div className="flex flex-col justify-between gap-2 rounded-lg border border-border/70 bg-background/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
              <span className={cn("font-medium", isBackward ? "text-primary" : "text-muted-foreground")}>
                {isBackward ? "← BACKWARD INFERENCE (effect → cause)" : "FORWARD CAUSAL GRAPH (cause → effect) →"}
              </span>
              <span className="text-muted-foreground">exact variable elimination</span>
            </div>
            <svg viewBox="0 0 580 78" className="h-[78px] w-full select-none" aria-label="Causal graph">
              <defs>
                <marker id="st-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 7 4 L 0 7 z" className="fill-primary/80" />
                </marker>
                <marker id="st-back" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 7 1 L 0 4 L 7 7 z" className="fill-amber-400" />
                </marker>
              </defs>
              {scenario === "encounter" ? (
                <>
                  <line x1="158" y1="39" x2="218" y2="39" className={isBackward ? "stroke-amber-400" : "stroke-muted-foreground/60"} strokeWidth={isBackward ? 2 : 1.5} markerEnd="url(#st-arr)" markerStart={isBackward ? "url(#st-back)" : undefined} />
                  <line x1="358" y1="39" x2="418" y2="39" className={isBackward ? "stroke-amber-400" : "stroke-muted-foreground/60"} strokeWidth={isBackward ? 2 : 1.5} markerEnd="url(#st-arr)" markerStart={isBackward ? "url(#st-back)" : undefined} />
                  <path
                    d="M 158 22 C 250 4, 330 4, 418 22"
                    fill="none"
                    className={forbidStormPatrol ? "stroke-destructive/80" : "stroke-muted-foreground/40"}
                    strokeWidth="1.5"
                    strokeDasharray={forbidStormPatrol ? "4 3" : undefined}
                    markerEnd="url(#st-arr)"
                  />
                  {forbidStormPatrol ? (
                    <text x="290" y="13" textAnchor="middle" className="fill-destructive font-mono text-[9.5px]">
                      hard rule: forbid(storm + patrol)
                    </text>
                  ) : null}
                  {[
                    { id: "weather", x: 24, sub: evidence.weather ? `pin: ${evidence.weather}` : "upstream cause" },
                    { id: "terrain", x: 224, sub: evidence.terrain ? `pin: ${evidence.terrain}` : "setting" },
                    { id: "encounter", x: 424, sub: evidence.encounter ? `pin: ${evidence.encounter}` : "outcome" },
                  ].map((n) => (
                    <g key={n.id} transform={`translate(${n.x}, 20)`}>
                      <rect width="132" height="38" rx="7" className={cn("stroke-[1.3]", evidence[n.id] ? "fill-primary/15 stroke-primary" : "fill-card stroke-border")} />
                      <text x="66" y="16" textAnchor="middle" className="fill-foreground font-mono text-[10.5px] font-medium">{n.id}</text>
                      <text x="66" y="30" textAnchor="middle" className={cn("font-mono text-[9px]", evidence[n.id] ? "fill-primary" : "fill-muted-foreground")}>{n.sub}</text>
                    </g>
                  ))}
                </>
              ) : (
                <>
                  <line x1="138" y1="39" x2="162" y2="39" className={isBackward ? "stroke-amber-400" : "stroke-primary/65"} strokeWidth={isBackward ? 2 : 1.4} markerEnd="url(#st-arr)" markerStart={isBackward ? "url(#st-back)" : undefined} />
                  <line x1="278" y1="39" x2="302" y2="39" className={isBackward ? "stroke-amber-400" : "stroke-primary/65"} strokeWidth={isBackward ? 2 : 1.4} markerEnd="url(#st-arr)" markerStart={isBackward ? "url(#st-back)" : undefined} />
                  <line x1="418" y1="39" x2="442" y2="39" className={isBackward ? "stroke-amber-400" : "stroke-primary/65"} strokeWidth={isBackward ? 2 : 1.4} markerEnd="url(#st-arr)" markerStart={isBackward ? "url(#st-back)" : undefined} />
                  {[
                    { id: "culprit", x: 22 },
                    { id: "motive", x: 164 },
                    { id: "method", x: 304 },
                    { id: "clue", x: 444 },
                  ].map((n) => (
                    <g key={n.id} transform={`translate(${n.x}, 20)`}>
                      <rect width="114" height="38" rx="7" className={cn("stroke-[1.3]", evidence[n.id] ? "fill-primary/15 stroke-primary" : "fill-card stroke-border")} />
                      <text x="57" y="16" textAnchor="middle" className="fill-foreground font-mono text-[10.5px] font-medium">{n.id}</text>
                      <text x="57" y="30" textAnchor="middle" className={cn("font-mono text-[9px]", evidence[n.id] ? "fill-primary" : "fill-muted-foreground")}>
                        {evidence[n.id] ? `pin: ${evidence[n.id]}` : "inferred"}
                      </text>
                    </g>
                  ))}
                </>
              )}
            </svg>
            <p className="rounded bg-muted/40 px-2.5 py-1.5 font-mono text-[10.5px] leading-relaxed text-foreground/90">
              {activeBeat.narrative}
            </p>
          </div>
        </div>

        {/* Posterior bars with prior delta ticks! */}
        {!result ? (
          <p className="font-mono text-xs text-muted-foreground">Running variable elimination…</p>
        ) : result.impossible ? (
          <div className="flex items-center justify-between rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 font-mono text-xs text-destructive">
            <span>Zero-probability evidence: {result.message}</span>
            <Button size="xs" variant="outline" onClick={() => setEvidence({})}>
              reset
            </Button>
          </div>
        ) : (
          <div className={cn("grid gap-2.5", desc.variables.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
            {desc.variables.map((v) => {
              const probs = result.posteriors?.[v.id] ?? {}
              const priors = result.priors?.[v.id] ?? {}
              const pinned = evidence[v.id]
              return (
                <div key={v.id} className="space-y-1.5 rounded-md border border-border/80 bg-background/70 p-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-medium text-foreground">{v.id}</span>
                    {pinned ? (
                      <button
                        type="button"
                        onClick={() => toggleEvidence(v.id, pinned)}
                        className="text-[10px] text-primary hover:underline"
                      >
                        pinned ×
                      </button>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">click to pin</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {v.domain.map((val) => {
                      const p = probs[val] ?? 0
                      const p0 = priors[val] ?? 0
                      const delta = (p - p0) * 100
                      const isPinned = pinned === val
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => toggleEvidence(v.id, val)}
                          className={cn(
                            "w-full rounded px-2 py-1 text-left font-mono text-[11px] transition-colors",
                            isPinned ? "bg-primary/15 ring-1 ring-primary" : "hover:bg-muted/70",
                            p === 0 && !isPinned && "opacity-40",
                          )}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={isPinned ? "font-medium text-foreground" : "text-foreground/90"}>
                              {val}
                            </span>
                            <span className="tabular-nums text-muted-foreground">
                              {formatPct(p)}
                              {!isPinned && Math.abs(delta) >= 1 ? (
                                <span className={cn("ml-1 text-[9.5px]", delta > 0 ? "text-success-text" : "text-destructive")}>
                                  {delta > 0 ? `+${delta.toFixed(0)}` : delta.toFixed(0)}
                                </span>
                              ) : null}
                            </span>
                          </div>
                          <div className="relative mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            {/* Baseline prior marker tick */}
                            <div
                              className="absolute top-0 bottom-0 z-10 w-0.5 bg-foreground/45"
                              style={{ left: `${Math.min(99, p0 * 100)}%` }}
                              title={`Prior: ${formatPct(p0)}`}
                            />
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-200",
                                isPinned ? "bg-primary" : "bg-primary/70",
                              )}
                              style={{ width: `${Math.max(p * 100, 0)}%` }}
                            />
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {result && !result.impossible ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 font-mono text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground">exact posterior draws:</span>
              {result.samples.map((s, idx) => (
                <span key={idx} className="rounded border border-border bg-muted/40 px-2 py-0.5 text-foreground/90">
                  {Object.values(s).join(" · ")}
                </span>
              ))}
            </div>
            <Button size="xs" variant="ghost" onClick={() => setSeed((s) => s + 1)}>
              <DicesIcon className="size-3" />
              seed {seed}
            </Button>
          </div>
        ) : null}
      </div>

      {showCode ? <CodeDrawer code={codeSnippet} /> : null}
    </div>
  )
}

// ─── 3. ILLUSTRATED TILEMAP LOCAL REPAIR (Blast Radius vs Full Re-solve) ─────

const BIOMES = [
  { name: "water", tile: "/art/tile-water.webp", fill: "#1e4b6e" },
  { name: "coast", tile: "/art/tile-coast.webp", fill: "#bfa77a" },
  { name: "forest", tile: "/art/tile-forest.webp", fill: "#3e6e4d" },
  { name: "peak", tile: "/art/tile-peak.webp", fill: "#8c8780" },
] as const

const MAP_W = 12
const MAP_H = 6

function buildBiomeSpec(): NetworkSpec {
  const n = MAP_W * MAP_H
  const edges: Array<Array<[number, number]>> = Array.from({ length: n }, () => [])
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x
      if (x + 1 < MAP_W) edges[i]!.push([i + 1, 0])
      if (x > 0) edges[i]!.push([i - 1, 0])
      if (y + 1 < MAP_H) edges[i]!.push([i + MAP_W, 0])
      if (y > 0) edges[i]!.push([i - MAP_W, 0])
    }
  }
  const pairTable = [
    7, 4, 0, 0,
    4, 3, 5, 0,
    0, 5, 7, 4,
    0, 0, 4, 6,
  ]
  const unary: Array<Array<[number, number]>> = Array.from({ length: n }, (_, i) => {
    const x = i % MAP_W
    return [
      [0, x < 3 ? 28 : 4],
      [1, x < 5 ? 16 : 6],
      [2, 12],
      [3, x > 7 ? 24 : 4],
    ]
  })
  return {
    labels: 4,
    edges,
    tables: [pairTable],
    unary,
  }
}

const BIOME_SPEC = buildBiomeSpec()

export function NetworkRepairExhibit() {
  const { engine } = useAcausalEngine()
  const [seed, setSeed] = useState(14)
  const [brush, setBrush] = useState<number>(3)
  const [labels, setLabels] = useState<number[] | null>(null)
  const [editedCells, setEditedCells] = useState<Set<number>>(new Set())
  const [blastRadius, setBlastRadius] = useState<Set<number>>(new Set())
  const [lastRepair, setLastRepair] = useState<NetworkRepair | null>(null)
  const [compareChanged, setCompareChanged] = useState<number | null>(null)
  const [refusalDemo, setRefusalDemo] = useState<NetworkSolution | null>(null)
  const [showCode, setShowCode] = useState(false)
  const draggingRef = useRef(false)

  useEffect(() => {
    if (!engine) return
    const sol = engine.networkSolve(BIOME_SPEC, seed, { maxDecisions: 6000, maxBacktracks: 600 })
    if (sol.status === "solved") {
      setLabels(sol.labels)
      setEditedCells(new Set())
      setBlastRadius(new Set())
      setLastRepair(null)
      setCompareChanged(null)
      setRefusalDemo(null)
    }
  }, [engine, seed])

  const violations = useMemo(() => {
    if (!engine || !labels) return 0
    return engine.networkViolations(BIOME_SPEC, labels)
  }, [engine, labels])

  const brokenEdges = useMemo(() => {
    const segs: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
    const cells = new Set<number>()
    if (!labels) return { segs, cells }
    const table = BIOME_SPEC.tables[0]!
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = y * MAP_W + x
        const a = labels[i]!
        if (x + 1 < MAP_W) {
          const j = i + 1
          if (table[a * 4 + labels[j]!] === 0) {
            cells.add(i); cells.add(j)
            segs.push({ x1: x + 1, y1: y + 0.08, x2: x + 1, y2: y + 0.92 })
          }
        }
        if (y + 1 < MAP_H) {
          const j = i + MAP_W
          if (table[a * 4 + labels[j]!] === 0) {
            cells.add(i); cells.add(j)
            segs.push({ x1: x + 0.08, y1: y + 1, x2: x + 0.92, y2: y + 1 })
          }
        }
      }
    }
    return { segs, cells }
  }, [labels])

  function paintCell(idx: number, forceBrush = brush) {
    setLabels((prev) => {
      if (!prev || prev[idx] === forceBrush) return prev
      const next = [...prev]
      next[idx] = forceBrush
      return next
    })
    setEditedCells((prev) => new Set(prev).add(idx))
    setBlastRadius(new Set())
    setLastRepair(null)
    setCompareChanged(null)
    setRefusalDemo(null)
  }

  function smashPeakIntoOcean() {
    if (!labels) return
    const waterIdx = labels.findIndex((l) => l === 0)
    if (waterIdx >= 0) paintCell(waterIdx, 3)
  }

  function runRepair() {
    if (!engine || !labels) return
    const before = labels
    const rep = engine.networkRepair(BIOME_SPEC, labels, seed + 101, {
      maxRadius: 5,
      maxDecisions: 6000,
      maxBacktracks: 600,
      maxRounds: 32,
    })
    setLastRepair(rep)
    setCompareChanged(null)
    setRefusalDemo(null)
    if (rep.status === "repaired") {
      const changed = new Set<number>()
      rep.labels.forEach((v, i) => {
        if (v !== before[i]) changed.add(i)
      })
      setLabels(rep.labels)
      setBlastRadius(changed)
    }
  }

  function runFullResolveCompare() {
    if (!engine || !labels) return
    const before = labels
    const sol = engine.networkSolve(BIOME_SPEC, seed + 55, { maxDecisions: 6000, maxBacktracks: 600 })
    if (sol.status === "solved") {
      const changed = new Set<number>()
      sol.labels.forEach((v, i) => {
        if (v !== before[i]) changed.add(i)
      })
      setLabels(sol.labels)
      setBlastRadius(changed)
      setLastRepair(null)
      setCompareChanged(changed.size)
    }
  }

  const totalCells = MAP_W * MAP_H
  const preservedPct =
    lastRepair?.status === "repaired"
      ? Math.round(((totalCells - lastRepair.changed) / totalCells) * 100)
      : compareChanged != null
        ? Math.round(((totalCells - compareChanged) / totalCells) * 100)
        : null

  const codeSnippet = `import { init, networkSolve, networkViolations, networkRepair } from "acausal"

await init()
const map = networkSolve(biomeSpec, ${seed}, { maxDecisions: 6000 })
// Edit a single tile directly (breaks adjacency: water ↔ peak forbidden):
map.labels[idx] = 3
// Local repair heals ONLY the minimal surrounding neighborhood:
const repaired = networkRepair(biomeSpec, map.labels, ${seed + 101}, { maxRadius: 5 })`

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11px] text-muted-foreground">paint:</span>
          {BIOMES.map((b, i) => (
            <button
              key={b.name}
              type="button"
              onClick={() => setBrush(i)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] transition-colors",
                brush === i
                  ? "border-primary bg-primary/15 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <img src={b.tile} alt="" className="size-3.5 rounded-[2px] object-cover" />
              {b.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="outline" onClick={smashPeakIntoOcean}>
            <FlameIcon className="size-3" />
            smash peak into ocean
          </Button>
          <Button
            size="xs"
            variant={violations > 0 ? "default" : "outline"}
            onClick={runRepair}
            disabled={!labels || violations === 0}
          >
            <WrenchIcon className="size-3" />
            repair locally
          </Button>
          <Button size="xs" variant="ghost" onClick={runFullResolveCompare} disabled={!labels}>
            compare: full re-solve
          </Button>
          <Button size="xs" variant="outline" onClick={() => setSeed((s) => s + 1)}>
            <DicesIcon className="size-3" />
            seed {seed}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => engine && setRefusalDemo(engine.networkSolve(BIOME_SPEC, seed + 77, { maxDecisions: 6 }))}
          >
            <ShieldAlertIcon className="size-3" />
            tight budget
          </Button>
          <Button size="xs" variant={showCode ? "default" : "ghost"} onClick={() => setShowCode((v) => !v)}>
            <Code2Icon className="size-3" />
            code
          </Button>
        </div>
      </div>

      <div
        className="space-y-3 p-4"
        onPointerUp={() => {
          draggingRef.current = false
        }}
        onPointerLeave={() => {
          draggingRef.current = false
        }}
      >
        {!labels ? (
          <p className="py-12 text-center font-mono text-xs text-muted-foreground">Solving 12×6 illustrated overworld…</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border/80 bg-[#0b1016] p-1.5">
            <svg
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              className="block w-full cursor-crosshair select-none rounded-sm"
              aria-label="Illustrated 12x6 biome tilemap with local networkRepair"
            >
              {labels.map((lbl, idx) => {
                const x = idx % MAP_W
                const y = Math.floor(idx / MAP_W)
                const biome = BIOMES[lbl] ?? BIOMES[0]
                const inBlast = blastRadius.has(idx)
                const isEdited = editedCells.has(idx)
                const dimUntouched = blastRadius.size > 0 && !inBlast && !isEdited
                return (
                  <g
                    key={idx}
                    onPointerDown={() => {
                      draggingRef.current = true
                      paintCell(idx)
                    }}
                    onPointerEnter={() => {
                      if (draggingRef.current) paintCell(idx)
                    }}
                  >
                    <image
                      href={biome.tile}
                      x={x}
                      y={y}
                      width="1.01"
                      height="1.01"
                      preserveAspectRatio="xMidYMid slice"
                      opacity={dimUntouched ? 0.58 : 1}
                    />
                    <rect
                      x={x}
                      y={y}
                      width="1"
                      height="1"
                      fill="none"
                      stroke={inBlast ? "#f59e0b" : isEdited && violations > 0 ? "#ef4444" : "rgba(0,0,0,0.22)"}
                      strokeWidth={inBlast ? 0.08 : isEdited && violations > 0 ? 0.07 : 0.025}
                    />
                  </g>
                )
              })}

              {/* Glowing red fault lines strictly along illegal shared borders */}
              {brokenEdges.segs.map((s, i) => (
                <line
                  key={i}
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  stroke="#ef4444"
                  strokeWidth="0.11"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              ))}
            </svg>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {violations > 0 ? (
              <Chip tone="destructive" size="xs">
                {violations} forbidden border{violations === 1 ? "" : "s"} — click Repair locally
              </Chip>
            ) : lastRepair?.status === "repaired" ? (
              <Chip tone="success" size="xs">
                repaired {lastRepair.changed}/{totalCells} tiles ({preservedPct}% of map preserved untouched!) · {lastRepair.rounds} rounds
              </Chip>
            ) : compareChanged != null ? (
              <Chip tone="warning" size="xs">
                full re-solve overwrote {compareChanged}/{totalCells} tiles ({100 - (preservedPct ?? 0)}% churn — compare with local repair!)
              </Chip>
            ) : (
              <Chip tone="muted" size="xs">
                0 violations · rule chain: water ↔ coast ↔ forest ↔ peak · click or smash peak into ocean
              </Chip>
            )}
          </div>
          {refusalDemo?.status === "refused" ? (
            <Chip tone="warning" size="xs">
              typed refusal: {refusalDemo.reason} ({refusalDemo.decisions} decisions)
            </Chip>
          ) : null}
        </div>
      </div>

      {showCode ? <CodeDrawer code={codeSnippet} /> : null}
    </div>
  )
}

// ─── 4. ANALYTICAL DISTRIBUTIONS — VISUAL STAGE FOR EVERY CURVE ──────────────

type DistPresetId = "logNormal" | "normal" | "beta" | "gamma" | "poisson"

const DIST_PRESETS: Record<
  DistPresetId,
  {
    label: string
    useCase: string
    p1Label: string
    p1Min: number
    p1Max: number
    p1Step: number
    p1Default: number
    p2Label: string
    p2Min: number
    p2Max: number
    p2Step: number
    p2Default: number
    makeSpec: (a: number, b: number) => DistributionSpec
  }
> = {
  logNormal: {
    label: "organic scale (logNormal)",
    useCase: "Multiplicative growth: many saplings, occasional towering ancients",
    p1Label: "log-mean μ",
    p1Min: 0.1,
    p1Max: 1.6,
    p1Step: 0.1,
    p1Default: 0.6,
    p2Label: "skew σ",
    p2Min: 0.15,
    p2Max: 0.9,
    p2Step: 0.05,
    p2Default: 0.45,
    makeSpec: (a, b) => ({ type: "logNormal", mean: a, stddev: b }),
  },
  normal: {
    label: "precision spread (normal)",
    useCase: "Symmetric bell curve around a target mean (shot grouping, sensor noise)",
    p1Label: "center μ",
    p1Min: 20,
    p1Max: 120,
    p1Step: 5,
    p1Default: 60,
    p2Label: "spread σ",
    p2Min: 2,
    p2Max: 25,
    p2Step: 1,
    p2Default: 9,
    makeSpec: (a, b) => ({ type: "normal", mean: a, stddev: b }),
  },
  beta: {
    label: "bounded quality (beta)",
    useCase: "Values strictly in [0, 1] shaped continuously from skewed-low to U-shaped to peaked-high",
    p1Label: "high pull α",
    p1Min: 0.5,
    p1Max: 10,
    p1Step: 0.5,
    p1Default: 2.0,
    p2Label: "low pull β",
    p2Min: 0.5,
    p2Max: 12,
    p2Step: 0.5,
    p2Default: 6.0,
    makeSpec: (a, b) => ({ type: "beta", alpha: a, beta: b }),
  },
  gamma: {
    label: "event pacing (gamma)",
    useCase: "Wait times between beats: bursty exponential at k=1, steady rhythm at k=6",
    p1Label: "rhythm shape k",
    p1Min: 0.75,
    p1Max: 8,
    p1Step: 0.25,
    p1Default: 2.5,
    p2Label: "tempo scale θ",
    p2Min: 0.5,
    p2Max: 4,
    p2Step: 0.25,
    p2Default: 1.5,
    makeSpec: (a, b) => ({ type: "gamma", shape: a, scale: b }),
  },
  poisson: {
    label: "spatial clusters (poisson)",
    useCase: "Natural integer counts per sector or time window with rate λ",
    p1Label: "mean rate λ",
    p1Min: 1,
    p1Max: 16,
    p1Step: 0.5,
    p1Default: 4.5,
    p2Label: "—",
    p2Min: 0,
    p2Max: 1,
    p2Step: 1,
    p2Default: 0,
    makeSpec: (a) => ({ type: "poisson", rate: a }),
  },
}

export function DistributionLabExhibit() {
  const { engine } = useAcausalEngine()
  const [kind, setKind] = useState<DistPresetId>("logNormal")
  const [p1, setP1] = useState(DIST_PRESETS.logNormal.p1Default)
  const [p2, setP2] = useState(DIST_PRESETS.logNormal.p2Default)
  const [seed, setSeed] = useState(42)

  function selectKind(next: DistPresetId) {
    setKind(next)
    setP1(DIST_PRESETS[next].p1Default)
    setP2(DIST_PRESETS[next].p2Default)
  }

  const preset = DIST_PRESETS[kind]

  const stats = useMemo(() => {
    if (!engine) return null
    const spec = preset.makeSpec(p1, p2)
    const rng = new engine.Rng(seed)
    const draws: number[] = []
    try {
      for (let i = 0; i < 2400; i++) draws.push(rng.sample(spec))
      const sorted = [...draws].sort((a, b) => a - b)
      const lo = sorted[Math.floor(sorted.length * 0.01)]!
      const hi = sorted[Math.floor(sorted.length * 0.99)]!
      const span = Math.max(hi - lo, 1e-6)
      const binCount = 36
      const bins = new Array<number>(binCount).fill(0)
      for (const v of draws) {
        if (v < lo || v > hi) continue
        const b = Math.min(binCount - 1, Math.floor(((v - lo) / span) * binCount))
        bins[b]!++
      }
      const maxBin = Math.max(1, ...bins)
      const mean = draws.reduce((acc, v) => acc + v, 0) / draws.length
      const p50 = sorted[Math.floor(sorted.length * 0.5)]!
      const p95 = sorted[Math.floor(sorted.length * 0.95)]!
      const rawPreview = draws.slice(0, 24)
      const normPreview = rawPreview.map((v) => Math.max(0.06, Math.min(1, (v - lo) / span)))
      return { bins, maxBin, lo, hi, mean, p50, p95, rawPreview, normPreview }
    } finally {
      rng.close()
    }
  }, [engine, preset, p1, p2, seed])

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <ChipGroup
          aria-label="Distribution family"
          size="xs"
          value={[kind]}
          onValueChange={(v) => v[0] && selectKind(v[0] as DistPresetId)}
        >
          {(Object.keys(DIST_PRESETS) as DistPresetId[]).map((k) => (
            <ChipGroupItem key={k} value={k}>
              {DIST_PRESETS[k].label}
            </ChipGroupItem>
          ))}
        </ChipGroup>
        <Button size="xs" variant="outline" onClick={() => setSeed((s) => s + 1)}>
          <DicesIcon className="size-3" />
          seed {seed}
        </Button>
      </div>

      <div className="space-y-4 p-4">
        {/* Bespoke live phenomenon visualizer for EVERY distribution family */}
        {stats ? (
          <div className="rounded-md border border-border/70 bg-background/80 p-2.5">
            {kind === "logNormal" ? (
              <svg viewBox="0 0 460 76" className="h-20 w-full select-none" aria-label="LogNormal organic heights">
                <line x1="0" y1="68" x2="460" y2="68" className="stroke-border" />
                {stats.normPreview.slice(0, 22).map((norm, i) => {
                  const x = 16 + i * 20.4
                  const h = 10 + norm * 54
                  return (
                    <g key={i} transform={`translate(${x}, 68)`}>
                      <line x1="0" y1="0" x2="0" y2={-h * 0.35} stroke="#78583e" strokeWidth="2" />
                      <polygon
                        points={`0,${-h} ${-5 - norm * 4},${-h * 0.25} ${5 + norm * 4},${-h * 0.25}`}
                        fill={norm > 0.72 ? "#4c8b5a" : "#376944"}
                      />
                    </g>
                  )
                })}
              </svg>
            ) : kind === "normal" ? (
              <svg viewBox="0 0 460 76" className="h-20 w-full select-none" aria-label="Normal 1D dispersion target">
                <line x1="20" y1="38" x2="440" y2="38" className="stroke-border" />
                {/* ±1σ band */}
                <rect x="165" y="16" width="130" height="44" rx="4" className="fill-primary/10 stroke-primary/35" strokeDasharray="3 3" />
                <line x1="230" y1="10" x2="230" y2="66" className="stroke-primary/70" strokeWidth="1.2" />
                {stats.rawPreview.map((v, i) => {
                  const z = (v - p1) / Math.max(1, p2)
                  const x = Math.max(24, Math.min(436, 230 + z * 65))
                  const y = 20 + ((i * 19) % 36)
                  return <circle key={i} cx={x} cy={y} r="3.2" className="fill-primary/85" />
                })}
                <text x="230" y="73" textAnchor="middle" className="fill-muted-foreground font-mono text-[9px]">
                  24 samples plotted around μ={p1} (shaded box = ±1σ)
                </text>
              </svg>
            ) : kind === "beta" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                  <span>24 bounded [0..1] quality rolls</span>
                  <span>grey &lt;0.4 · blue 0.4–0.7 · gold &gt;0.7</span>
                </div>
                <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-24">
                  {stats.rawPreview.map((q, i) => {
                    const color = q > 0.72 ? "#f59e0b" : q > 0.42 ? "#38bdf8" : "#64748b"
                    return (
                      <div key={i} className="flex flex-col items-center gap-0.5" title={`quality ${q.toFixed(2)}`}>
                        <div className="h-10 w-full overflow-hidden rounded-xs bg-muted/60 flex items-end">
                          <div style={{ height: `${Math.round(q * 100)}%`, background: color }} className="w-full transition-all" />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : kind === "gamma" ? (
              (() => {
                let acc = 0
                const times = stats.rawPreview.slice(0, 14).map((dt) => {
                  acc += dt
                  return acc
                })
                const maxT = Math.max(1, times[times.length - 1] ?? 1)
                return (
                  <svg viewBox="0 0 460 76" className="h-20 w-full select-none" aria-label="Gamma arrival timeline">
                    <line x1="16" y1="40" x2="444" y2="40" className="stroke-border" strokeWidth="1.5" />
                    {times.map((t, i) => {
                      const x = 16 + (t / maxT) * 424
                      return (
                        <g key={i}>
                          <line x1={x} y1="20" x2={x} y2="60" className="stroke-primary" strokeWidth="2" />
                          <circle cx={x} cy="40" r="3.5" className="fill-primary" />
                        </g>
                      )
                    })}
                    <text x="16" y="72" className="fill-muted-foreground font-mono text-[9px]">
                      14 sequential arrival beats · low k = clumpy bursts, high k = steady metronome
                    </text>
                  </svg>
                )
              })()
            ) : (
              <div className="grid grid-cols-8 gap-1.5">
                {stats.rawPreview.slice(0, 16).map((cnt, idx) => {
                  const n = Math.min(18, Math.max(0, Math.round(cnt)))
                  return (
                    <div
                      key={idx}
                      className="flex h-12 flex-col justify-between rounded border border-border/70 bg-card/70 p-1 font-mono text-[9px]"
                    >
                      <div className="flex flex-wrap gap-0.5">
                        {Array.from({ length: n }).map((_, d) => (
                          <span key={d} className="size-1.5 rounded-full bg-primary" />
                        ))}
                      </div>
                      <span className="self-end tabular-nums text-muted-foreground">{n}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : null}

        <div className="rounded-md border border-border/70 bg-background/70 p-3">
          {stats ? (
            <>
              <svg viewBox="0 0 360 100" className="h-24 w-full select-none" aria-label="Distribution curve">
                {stats.bins.map((count, i) => {
                  const h = Math.max(2, (count / stats.maxBin) * 86)
                  return <rect key={i} x={i * 10 + 1} y={94 - h} width="8" height={h} rx="1.5" className="fill-primary/70" />
                })}
                <polyline
                  fill="none"
                  className="stroke-primary"
                  strokeWidth="1.75"
                  points={stats.bins.map((count, i) => `${i * 10 + 5},${(94 - (count / stats.maxBin) * 86).toFixed(1)}`).join(" ")}
                />
              </svg>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                <span>{preset.useCase}</span>
                <span>
                  median <strong className="text-foreground">{stats.p50.toFixed(2)}</strong> · p95{" "}
                  <strong className="text-foreground">{stats.p95.toFixed(2)}</strong>
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-24 items-center justify-center font-mono text-xs text-muted-foreground">
              Sampling…
            </div>
          )}
        </div>

        <div className={cn("grid gap-4", kind !== "poisson" && "sm:grid-cols-2")}>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-muted-foreground">{preset.p1Label}</span>
              <span className="tabular-nums text-foreground">{p1.toFixed(2)}</span>
            </div>
            <Slider
              min={preset.p1Min}
              max={preset.p1Max}
              step={preset.p1Step}
              value={[p1]}
              onValueChange={(v) => {
                const next = Array.isArray(v) ? v[0] : v
                if (typeof next === "number") setP1(next)
              }}
            />
          </div>
          {kind !== "poisson" ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-muted-foreground">{preset.p2Label}</span>
                <span className="tabular-nums text-foreground">{p2.toFixed(2)}</span>
              </div>
              <Slider
                min={preset.p2Min}
                max={preset.p2Max}
                step={preset.p2Step}
                value={[p2]}
                onValueChange={(v) => {
                  const next = Array.isArray(v) ? v[0] : v
                  if (typeof next === "number") setP2(next)
                }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

// ─── 5. MARKOV BLENDING & ADAPTIVE WEIGHTED TABLES ───────────────────────────

const NORDIC_CORPUS = [
  "skjold", "fjord", "valheim", "kaldor", "heimdal", "solvik", "torgrim", "bjorn",
  "ulfrik", "astrid", "sigurd", "halvar", "lindholm", "nordvik", "eyvind", "soren",
  "frostvik", "grimnir", "alvar", "runar", "skagen", "viggo", "torstein", "kaldvik",
]

const CELTIC_CORPUS = [
  "caerwyn", "alwyn", "brennan", "rowan", "morwen", "elowen", "taliesin", "gwenllian",
  "rhiannon", "corwyn", "taranis", "aeron", "bramwell", "ceridwen", "drystan", "emrys",
  "fionn", "kieran", "lloyd", "morrigan", "niamh", "orlaith", "pendaran", "tristan",
]

export function SequenceAndLootExhibit() {
  const { engine } = useAcausalEngine()
  const [mode, setMode] = useState<"markov" | "loot">("markov")
  const [blend, setBlend] = useState(50)
  const [seed, setSeed] = useState(9)
  const [copiedNames, setCopiedNames] = useState(false)

  const [pityEnabled, setPityEnabled] = useState(true)
  const [pulls, setPulls] = useState<string[]>([])
  const [legendaryBonus, setLegendaryBonus] = useState(0)
  const [probHistory, setProbHistory] = useState<number[]>([0.03])

  const generated = useMemo(() => {
    if (!engine || mode !== "markov") return []
    const a = new engine.Markov(2)
    const b = new engine.Markov(2)
    a.learn(NORDIC_CORPUS.map((w) => w.split("")))
    b.learn(CELTIC_CORPUS.map((w) => w.split("")))
    const wa = Math.max(0.01, (100 - blend) / 100)
    const wb = Math.max(0.01, blend / 100)
    const blended = engine.Markov.blend(
      [
        [a, wa],
        [b, wb],
      ],
      "arithmetic",
    )
    const rng = new engine.Rng(seed)
    const out: Array<{ name: string; perplexity: number }> = []
    const seen = new Set<string>()
    try {
      for (let i = 0; i < 45 && out.length < 10; i++) {
        const seq = blended.generate(rng, { min: 4, max: 9, maxAttempts: 24 })
        const name = seq.join("")
        if (name.length >= 4 && !seen.has(name)) {
          seen.add(name)
          out.push({ name, perplexity: blended.score(seq).perplexity })
        }
      }
      return out
    } finally {
      rng.close()
      blended.close()
      a.close()
      b.close()
    }
  }, [engine, mode, blend, seed])

  const lootProbs = useMemo(() => {
    if (!engine) return { common: 0.6, uncommon: 0.25, rare: 0.12, legendary: 0.03 }
    const w = new engine.Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 })
    try {
      if (legendaryBonus > 0) w.adjust("legendary", legendaryBonus)
      return w.probabilities()
    } finally {
      w.close()
    }
  }, [engine, legendaryBonus])

  function pullOne() {
    if (!engine) return
    const w = new engine.Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 })
    const rng = new engine.Rng(seed + pulls.length * 31)
    try {
      if (legendaryBonus > 0) w.adjust("legendary", legendaryBonus)
      const hit = w.draw(rng)
      const nextBonus = hit === "legendary" ? 0 : pityEnabled ? legendaryBonus + 6 : legendaryBonus
      const wNext = new engine.Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 })
      if (nextBonus > 0) wNext.adjust("legendary", nextBonus)
      const nextP = wNext.probabilities().legendary ?? 0.03
      wNext.close()
      setPulls((prev) => [hit, ...prev].slice(0, 12))
      setLegendaryBonus(nextBonus)
      setProbHistory((prev) => [...prev, nextP].slice(-20))
    } finally {
      rng.close()
      w.close()
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <ChipGroup
          aria-label="Tool mode"
          size="xs"
          value={[mode]}
          onValueChange={(v) => v[0] && setMode(v[0] as "markov" | "loot")}
        >
          <ChipGroupItem value="markov">blended markov chains</ChipGroupItem>
          <ChipGroupItem value="loot">adaptive pity-timer odds</ChipGroupItem>
        </ChipGroup>

        <div className="flex items-center gap-1.5">
          {mode === "markov" ? (
            <>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  void navigator.clipboard.writeText(generated.map((g) => g.name).join("\n"))
                  setCopiedNames(true)
                  setTimeout(() => setCopiedNames(false), 1400)
                }}
              >
                {copiedNames ? <CheckIcon className="size-3 text-success-text" /> : <CopyIcon className="size-3" />}
                {copiedNames ? "copied" : "copy list"}
              </Button>
              <Button size="xs" variant="outline" onClick={() => setSeed((s) => s + 1)}>
                <DicesIcon className="size-3" />
                seed {seed}
              </Button>
            </>
          ) : (
            <>
              <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                <Switch size="sm" checked={pityEnabled} onCheckedChange={setPityEnabled} />
                pity (+6 wt/miss)
              </label>
              <Button size="xs" variant="default" onClick={pullOne}>
                <SparklesIcon className="size-3" />
                draw
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setPulls([])
                  setLegendaryBonus(0)
                  setProbHistory([0.03])
                }}
              >
                <RotateCcwIcon className="size-3" />
              </Button>
            </>
          )}
        </div>
      </div>

      {mode === "markov" ? (
        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-foreground">Corpus A: Nordic ({100 - blend}%)</span>
              <span className="text-foreground">Corpus B: Celtic ({blend}%)</span>
            </div>
            <Slider
              min={0}
              max={100}
              step={5}
              value={[blend]}
              onValueChange={(v) => {
                const next = Array.isArray(v) ? v[0] : v
                if (typeof next === "number") setBlend(next)
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {generated.map((item) => {
              const pplNorm = Math.min(100, Math.round((item.perplexity / 14) * 100))
              return (
                <div
                  key={item.name}
                  className="space-y-1 rounded-md border border-border/80 bg-background/70 px-2.5 py-2 font-mono"
                >
                  <div className="text-xs font-medium capitalize text-foreground">{item.name}</div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary/75" style={{ width: `${pplNorm}%` }} />
                  </div>
                  <div className="text-[10px] tabular-nums text-muted-foreground">
                    ppl {item.perplexity.toFixed(1)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <div className="grid gap-3 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(["common", "uncommon", "rare", "legendary"] as const).map((tier) => {
                const p = lootProbs[tier] ?? 0
                return (
                  <div
                    key={tier}
                    className={cn(
                      "rounded-md border p-2.5 font-mono",
                      tier === "legendary" ? "border-primary/60 bg-primary/10" : "border-border/80 bg-background/70",
                    )}
                  >
                    <div className="text-[10px] text-muted-foreground">{tier}</div>
                    <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">{formatPct(p)}</div>
                  </div>
                )
              })}
            </div>

            {/* Live Pity-Timer Probability Climb Sparkline */}
            <div className="rounded-md border border-border/80 bg-background/70 p-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                <span>legendary odds curve</span>
                <span className="tabular-nums text-primary">{formatPct(lootProbs.legendary ?? 0.03)}</span>
              </div>
              <svg viewBox="0 0 200 42" className="mt-1 h-10 w-full select-none" aria-label="Pity timer odds curve">
                <polyline
                  fill="none"
                  className="stroke-primary"
                  strokeWidth="2"
                  points={probHistory
                    .map((p, i) => {
                      const x = probHistory.length === 1 ? 100 : (i / (probHistory.length - 1)) * 192 + 4
                      const y = 38 - Math.min(1, p / 0.5) * 32
                      return `${x.toFixed(1)},${y.toFixed(1)}`
                    })
                    .join(" ")}
                />
              </svg>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="text-muted-foreground">draws:</span>
            {pulls.length === 0 ? (
              <span className="text-muted-foreground/70">click draw to watch legendary odds climb with each miss and reset on hit</span>
            ) : (
              pulls.map((hit, i) => (
                <Chip key={i} size="xs" tone={hit === "legendary" ? "primary" : hit === "rare" ? "success" : "muted"}>
                  {hit}
                </Chip>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
