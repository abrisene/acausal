import { useEffect, useMemo, useRef, useState } from "react"
import {
  CheckIcon,
  Code2Icon,
  CompassIcon,
  CopyIcon,
  DicesIcon,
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

// ─── 1. Hero Stage: Drag-to-Pan Infinite Procedural Archipelago (Counter) ────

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

function valueNoise2D(engine: AcausalEngine, seed: number, x: number, y: number, layer: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = smoothstep(x - ix)
  const fy = smoothstep(y - iy)
  const v00 = unit01(engine, seed, [ix, iy, layer])
  const v10 = unit01(engine, seed, [ix + 1, iy, layer])
  const v01 = unit01(engine, seed, [ix, iy + 1, layer])
  const v11 = unit01(engine, seed, [ix + 1, iy + 1, layer])
  const top = v00 + (v10 - v00) * fx
  const bot = v01 + (v11 - v01) * fx
  return top + (bot - top) * fy
}

function sampleElevation(engine: AcausalEngine, seed: number, wx: number, wy: number): number {
  const o1 = valueNoise2D(engine, seed, wx * 0.08, wy * 0.08, 1)
  const o2 = valueNoise2D(engine, seed, wx * 0.18, wy * 0.18, 2)
  const o3 = valueNoise2D(engine, seed, wx * 0.38, wy * 0.38, 3)
  return o1 * 0.56 + o2 * 0.29 + o3 * 0.15
}

function colorForElevation(h: number, m: number, palette: MapPalette): [number, number, number] {
  // Subtle contour band darkening every 0.08 elevation step
  const contour = Math.abs((h * 12.5) % 1 - 0.5) > 0.45 ? 0.87 : 1.0

  let rgb: [number, number, number]
  if (palette === "mars") {
    if (h < 0.34) rgb = [54, 30, 26]
    else if (h < 0.48) rgb = [98, 51, 38]
    else if (h < 0.62) rgb = [156, 82, 54]
    else if (h < 0.76) rgb = [204, 128, 84]
    else rgb = [242, 204, 174]
  } else if (palette === "thermal") {
    if (h < 0.32) rgb = [18, 24, 58]
    else if (h < 0.48) rgb = [56, 36, 118]
    else if (h < 0.62) rgb = [156, 48, 110]
    else if (h < 0.76) rgb = [232, 118, 56]
    else rgb = [252, 228, 132]
  } else {
    // Archipelago
    if (h < 0.31) rgb = [17, 42, 68] // abyss
    else if (h < 0.41) rgb = [24, 70, 102] // deep sea
    else if (h < 0.46) rgb = [42, 112, 134] // turquoise shallows
    else if (h < 0.495) rgb = [208, 189, 146] // sand beach
    else if (h < 0.62) rgb = m > 0.5 ? [54, 108, 72] : [92, 128, 74] // forest / meadow
    else if (h < 0.73) rgb = [98, 94, 86] // alpine rock
    else rgb = [232, 236, 242] // snow peak
  }

  return [
    Math.round(rgb[0] * contour),
    Math.round(rgb[1] * contour),
    Math.round(rgb[2] * contour),
  ]
}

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

  const GRID_W = 148
  const GRID_H = 62

  // Render high-DPI procedural world directly from stateless counterUnit()
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !engine) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const t0 = performance.now()

    const img = ctx.createImageData(GRID_W, GRID_H)
    const beacons: Array<{ px: number; py: number }> = []

    for (let py = 0; py < GRID_H; py++) {
      const wy = origin.y + py * 0.42
      for (let px = 0; px < GRID_W; px++) {
        const wx = origin.x + px * 0.42
        const h = sampleElevation(engine, seed, wx, wy)
        const m = valueNoise2D(engine, seed, wx * 0.1, wy * 0.1, 7)
        const [r, g, b] = colorForElevation(h, m, palette)
        const idx = (py * GRID_W + px) * 4
        img.data[idx] = r
        img.data[idx + 1] = g
        img.data[idx + 2] = b
        img.data[idx + 3] = 255

        // Stateless landmark beacon at integer world tiles on land
        const gx = Math.floor(wx)
        const gy = Math.floor(wy)
        if (
          h > 0.5 &&
          h < 0.7 &&
          Math.abs(wx - (gx + 0.5)) < 0.22 &&
          Math.abs(wy - (gy + 0.5)) < 0.22 &&
          unit01(engine, seed, [gx, gy, 99]) > 0.992
        ) {
          beacons.push({ px, py })
        }
      }
    }

    // Paint into offscreen buffer then scale crisp onto canvas
    const off = document.createElement("canvas")
    off.width = GRID_W
    off.height = GRID_H
    const offCtx = off.getContext("2d")
    if (!offCtx) return
    offCtx.putImageData(img, 0, 0)

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const rect = canvas.getBoundingClientRect()
    const cw = Math.max(300, Math.round(rect.width * dpr))
    const ch = Math.max(180, Math.round(rect.height * dpr))
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
    }
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(off, 0, 0, cw, ch)

    // Draw subtle coordinate graticule & glowing beacons
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    ctx.lineWidth = dpr
    const stepX = cw / 8
    const stepY = ch / 4
    for (let x = stepX; x < cw; x += stepX) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, ch)
      ctx.stroke()
    }
    for (let y = stepY; y < ch; y += stepY) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(cw, y)
      ctx.stroke()
    }

    for (const b of beacons) {
      const bx = (b.px / GRID_W) * cw
      const by = (b.py / GRID_H) * ch
      ctx.beginPath()
      ctx.arc(bx, by, 5.5 * dpr, 0, Math.PI * 2)
      ctx.fillStyle = "rgba(251, 191, 36, 0.28)"
      ctx.fill()
      ctx.beginPath()
      ctx.arc(bx, by, 2.3 * dpr, 0, Math.PI * 2)
      ctx.fillStyle = "#fde68a"
      ctx.fill()
    }
    setRenderMs(performance.now() - t0)
  }, [engine, seed, palette, origin])

  const inspectPos = cursor ?? { x: Math.round(origin.x + 28), y: Math.round(origin.y + 12) }
  const inspected = useMemo(() => {
    if (!engine) return null
    const word = engine.counterWord(u32(seed), [u32(inspectPos.x), u32(inspectPos.y), 1])
    const elev = sampleElevation(engine, seed, inspectPos.x, inspectPos.y)
    return {
      hex: `0x${(word >>> 0).toString(16).padStart(8, "0")}`,
      elev,
    }
  }, [engine, seed, inspectPos.x, inspectPos.y])

  const codeSnippet = `import { init, counterUnit, counterWord } from "acausal"

await init()
// O(1) stateless lookup at any world coordinate — zero mutable RNG state.
// counterUnit returns top 24 bits in [0, 2^24); divide by 2**24 for [0, 1).
const elevation = counterUnit(${seed}, [${inspectPos.x} >>> 0, ${inspectPos.y} >>> 0, 1]) / 16777216
const landmark  = counterUnit(${seed}, [${inspectPos.x} >>> 0, ${inspectPos.y} >>> 0, 99]) / 16777216 > 0.992
const tileHash  = counterWord(${seed}, [${inspectPos.x} >>> 0, ${inspectPos.y} >>> 0, 1]) // ${inspected?.hex ?? "0x..."}`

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
            <ChipGroupItem value="archipelago">archipelago</ChipGroupItem>
            <ChipGroupItem value="mars">mars topo</ChipGroupItem>
            <ChipGroupItem value="thermal">thermal</ChipGroupItem>
          </ChipGroup>
          <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline-flex sm:items-center sm:gap-1">
            <MoveIcon className="size-3 text-primary" />
            drag map to stream infinite coordinates
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              setOrigin((o) =>
                Math.abs(o.x) < 1 && Math.abs(o.y) < 1 ? { x: 10000, y: -4000 } : { x: 0, y: 0 },
              )
            }
          >
            <CompassIcon className="size-3" />
            {Math.abs(origin.x) < 1 && Math.abs(origin.y) < 1 ? "teleport (10000, -4000)" : "return (0, 0)"}
          </Button>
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
            className="block h-[260px] w-full cursor-grab active:cursor-grabbing sm:h-[320px]"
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
                x: Math.round(origin.x + nx * GRID_W * 0.42),
                y: Math.round(origin.y + ny * GRID_H * 0.42),
              })
              if (!dragRef.current.active) return
              const dx = ((e.clientX - dragRef.current.startX) / Math.max(1, rect.width)) * GRID_W * 0.42
              const dy = ((e.clientY - dragRef.current.startY) / Math.max(1, rect.height)) * GRID_H * 0.42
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

        {/* Crisp overlay HUD */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded bg-background/85 px-2 py-0.5 font-mono text-[10.5px] text-foreground backdrop-blur-sm border border-border/70">
            world ({origin.x.toFixed(0)}, {origin.y.toFixed(0)})
          </span>
          <span className="rounded bg-background/85 px-2 py-0.5 font-mono text-[10.5px] text-primary backdrop-blur-sm border border-border/70">
            seed {seed} · streaming on demand
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 px-4 py-2 font-mono text-[11px] text-muted-foreground">
        <span>
          cursor ({inspectPos.x}, {inspectPos.y}) · elevation{" "}
          <strong className="text-foreground tabular-nums">{inspected ? inspected.elev.toFixed(2) : "—"}</strong>
          {renderMs != null ? (
            <>
              {" · "}
              <strong className="text-primary tabular-nums">{(GRID_W * GRID_H).toLocaleString()} terrain samples in {renderMs.toFixed(1)} ms</strong>
            </>
          ) : null}
        </span>
        <span>drag anywhere or teleport 10,000 tiles away — return to spawn and every island is still there</span>
      </div>

      {showCode ? <CodeDrawer code={codeSnippet} /> : null}
    </div>
  )
}

// ─── 2. Offer Exhibit: Narrative Director & Mystery Clue Engine (Model) ──────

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
    setEvidence(next === "mystery" ? { clue: "vial_shards", motive: "coverup" } : { encounter: "smugglers" })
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
      for (const v of desc.variables) {
        posteriors[v.id] = model.posterior(v.id, evidence).probabilities
      }
      const rng = new engine.Rng(seed)
      const samples: Array<Record<string, string>> = []
      try {
        for (let i = 0; i < 3; i++) samples.push(model.sample(rng, evidence))
      } finally {
        rng.close()
      }
      return { posteriors, samples, impossible: false as const }
    } catch (e) {
      return {
        posteriors: null,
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

  const codeSnippet = `import { init, Model } from "acausal"

await init()
const director = new Model(${scenario === "mystery" ? "mysteryGraph" : "encounterGraph"})
// Pin any downstream story beat or player-discovered clue — upstream odds reshape cleanly:
const evidence = ${JSON.stringify(evidence)}
const inferred = director.posterior("${scenario === "mystery" ? "culprit" : "weather"}", evidence)
const scene    = director.sample(rng, evidence)`

  const activeBeat = useMemo(() => {
    if (scenario === "mystery") {
      const culprit = topOutcome(result?.posteriors?.culprit, "alchemist")
      const method = topOutcome(result?.posteriors?.method, "poison")
      const clue = topOutcome(result?.posteriors?.clue, "vial_shards")
      return {
        artKey: "mystery",
        weather: "storm" as string,
        badge: evidence.culprit ? `pinned culprit: ${evidence.culprit}` : `leading suspect: ${culprit.key} (${formatPct(culprit.prob)})`,
        detail: `${method.key.replace("_", " ")} · ${clue.key.replace("_", " ")}`,
      }
    }
    const enc = topOutcome(result?.posteriors?.encounter, "smugglers")
    const wx = topOutcome(result?.posteriors?.weather, "fog")
    const ter = topOutcome(result?.posteriors?.terrain, "coast")
    return {
      artKey: enc.key in SCENE_ART ? enc.key : "smugglers",
      weather: wx.key,
      badge: evidence.encounter ? `pinned beat: ${evidence.encounter}` : `most likely: ${enc.key} (${formatPct(enc.prob)})`,
      detail: `${wx.key} (${formatPct(wx.prob)}) · ${ter.key}`,
    }
  }, [scenario, result, evidence])

  const sceneArt = SCENE_ART[activeBeat.artKey] ?? SCENE_ART.smugglers!

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <ChipGroup
          aria-label="Story scenario"
          size="xs"
          value={[scenario]}
          onValueChange={(v) => v[0] && switchScenario(v[0] as ScenarioKind)}
        >
          <ChipGroupItem value="encounter">encounter director</ChipGroupItem>
          <ChipGroupItem value="mystery">mystery clue engine</ChipGroupItem>
        </ChipGroup>

        <div className="flex flex-wrap items-center gap-1.5">
          {scenario === "encounter" ? (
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
          ) : (
            <Button size="xs" variant="outline" onClick={() => setEvidence({ clue: "muddy_boots" })}>
              clue: muddy boots
            </Button>
          )}
          <Button size="xs" variant="ghost" onClick={() => setEvidence({})}>
            clear pins
          </Button>
          <Button size="xs" variant={showCode ? "default" : "ghost"} onClick={() => setShowCode((v) => !v)}>
            <Code2Icon className="size-3" />
            code
          </Button>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Live Illustrated Scene Vignette + Causal Graph */}
        <div className="grid gap-3 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-stretch">
          <div className="relative overflow-hidden rounded-lg border border-border/80 bg-[#0c1017] aspect-video md:aspect-auto md:min-h-[158px]">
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
            {/* Atmospheric weather wash reacts to inferred weather */}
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
                <span className="rounded bg-black/60 px-1.5 py-0.5 font-medium text-amber-200 backdrop-blur-xs">
                  {activeBeat.badge}
                </span>
                <span className="text-slate-200/85">{activeBeat.detail}</span>
              </div>
              <div className="mt-1 truncate text-[11px] font-medium text-white/95">
                {sceneArt.title} <span className="font-normal text-slate-300/85">— {sceneArt.subtitle}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-lg border border-border/70 bg-background/70 p-3">
            <div className="flex items-center justify-between font-mono text-[10.5px] text-muted-foreground">
              <span>{scenario === "encounter" ? "causal story graph · click any chip below to steer" : "detective clue graph · backward inference"}</span>
              <span className="text-primary">exact elimination</span>
            </div>
            <svg viewBox="0 0 580 74" className="h-[74px] w-full select-none" aria-label="Story causal graph">
          <defs>
            <marker id="st-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 1 L 7 4 L 0 7 z" className="fill-primary/80" />
            </marker>
          </defs>
          {scenario === "encounter" ? (
            <>
              <line x1="158" y1="37" x2="218" y2="37" className="stroke-muted-foreground/60" strokeWidth="1.5" markerEnd="url(#st-arr)" />
              <line x1="358" y1="37" x2="418" y2="37" className="stroke-muted-foreground/60" strokeWidth="1.5" markerEnd="url(#st-arr)" />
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
                  rule: no patrol in storms
                </text>
              ) : null}
              {[
                { id: "weather", x: 24, sub: evidence.weather ? `pin: ${evidence.weather}` : "upstream cause" },
                { id: "terrain", x: 224, sub: evidence.terrain ? `pin: ${evidence.terrain}` : "setting" },
                { id: "encounter", x: 424, sub: evidence.encounter ? `pin: ${evidence.encounter}` : "story beat" },
              ].map((n) => (
                <g key={n.id} transform={`translate(${n.x}, 18)`}>
                  <rect width="132" height="38" rx="7" className={cn("stroke-[1.3]", evidence[n.id] ? "fill-primary/15 stroke-primary" : "fill-card stroke-border")} />
                  <text x="66" y="16" textAnchor="middle" className="fill-foreground font-mono text-[10.5px] font-medium">{n.id}</text>
                  <text x="66" y="30" textAnchor="middle" className={cn("font-mono text-[9px]", evidence[n.id] ? "fill-primary" : "fill-muted-foreground")}>{n.sub}</text>
                </g>
              ))}
            </>
          ) : (
            <>
              <line x1="138" y1="37" x2="162" y2="37" className="stroke-primary/65" strokeWidth="1.4" markerEnd="url(#st-arr)" />
              <line x1="278" y1="37" x2="302" y2="37" className="stroke-primary/65" strokeWidth="1.4" markerEnd="url(#st-arr)" />
              <line x1="418" y1="37" x2="442" y2="37" className="stroke-primary/65" strokeWidth="1.4" markerEnd="url(#st-arr)" />
              {[
                { id: "culprit", x: 22 },
                { id: "motive", x: 164 },
                { id: "method", x: 304 },
                { id: "clue", x: 444 },
              ].map((n) => (
                <g key={n.id} transform={`translate(${n.x}, 18)`}>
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
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              {scenario === "encounter"
                ? "Pin a downstream beat like smugglers or patrol, and watch upstream weather and terrain odds reshape automatically — with zero impossible storm+patrol scenes."
                : "Pin any clue discovered at the crime scene to run exact backward inference over culprit, motive, and method."}
            </p>
          </div>
        </div>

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
                            <span className="tabular-nums text-muted-foreground">{formatPct(p)}</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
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
              <span className="text-muted-foreground">posterior samples:</span>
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

// ─── 3. Offer Exhibit: 12×6 Illustrated Biome Map + Local Blast-Radius Repair ─

const BIOMES = [
  { name: "water", fill: "#1e4b6e", stroke: "#132f47", glyph: "≈" },
  { name: "coast", fill: "#bfa77a", stroke: "#6f5f42", glyph: "·" },
  { name: "forest", fill: "#3e6e4d", stroke: "#22422d", glyph: "♣" },
  { name: "peak", fill: "#8c8780", stroke: "#484542", glyph: "▲" },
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
  const unary: Array<Array<[number, number]>> = Array.from({ length: n }, () => [
    [0, 10],
    [1, 10],
    [2, 13],
    [3, 10],
  ])
  const allNodes = Array.from({ length: n }, (_, i) => i)
  return {
    labels: 4,
    edges,
    tables: [pairTable],
    unary,
    counts: [
      { nodes: allNodes, labels: [0], min: 10, max: 26 },
      { nodes: allNodes, labels: [3], min: 8, max: 20 },
    ],
  }
}

const BIOME_SPEC = buildBiomeSpec()

export function NetworkRepairExhibit() {
  const { engine } = useAcausalEngine()
  const [seed, setSeed] = useState(14)
  const [brush, setBrush] = useState<number>(3)
  const [labels, setLabels] = useState<number[] | null>(null)
  const [blastRadius, setBlastRadius] = useState<Set<number>>(new Set())
  const [lastRepair, setLastRepair] = useState<NetworkRepair | null>(null)
  const [refusalDemo, setRefusalDemo] = useState<NetworkSolution | null>(null)
  const [showCode, setShowCode] = useState(false)
  const draggingRef = useRef(false)

  useEffect(() => {
    if (!engine) return
    const sol = engine.networkSolve(BIOME_SPEC, seed, { maxDecisions: 6000, maxBacktracks: 600 })
    if (sol.status === "solved") {
      setLabels(sol.labels)
      setBlastRadius(new Set())
      setLastRepair(null)
      setRefusalDemo(null)
    }
  }, [engine, seed])

  const violations = useMemo(() => {
    if (!engine || !labels) return 0
    return engine.networkViolations(BIOME_SPEC, labels)
  }, [engine, labels])

  const brokenCells = useMemo(() => {
    const broken = new Set<number>()
    if (!labels) return broken
    const table = BIOME_SPEC.tables[0]!
    for (let i = 0; i < labels.length; i++) {
      const a = labels[i]!
      for (const [j] of BIOME_SPEC.edges[i]!) {
        const b = labels[j]!
        if (table[a * 4 + b] === 0) {
          broken.add(i)
          broken.add(j)
        }
      }
    }
    return broken
  }, [labels])

  function paintCell(idx: number) {
    setLabels((prev) => {
      if (!prev || prev[idx] === brush) return prev
      const next = [...prev]
      next[idx] = brush
      return next
    })
    setBlastRadius(new Set())
    setLastRepair(null)
    setRefusalDemo(null)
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

  const codeSnippet = `import { init, networkSolve, networkViolations, networkRepair } from "acausal"

await init()
const solved = networkSolve(biomeSpec, ${seed}, { maxDecisions: 6000 })
// Designer edits a tile directly (creating local rule violations):
solved.labels[cellIndex] = 3 // Peak next to Water -> forbidden!
console.log(networkViolations(biomeSpec, solved.labels))
// Heal ONLY the minimal local neighborhood while leaving the rest of the world untouched:
const repaired = networkRepair(biomeSpec, solved.labels, ${seed + 101}, { maxRadius: 5 })`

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
              <span className="size-2.5 rounded-xs" style={{ background: b.fill }} />
              {b.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="xs"
            variant={violations > 0 ? "default" : "outline"}
            onClick={runRepair}
            disabled={!labels || violations === 0}
          >
            <WrenchIcon className="size-3" />
            Repair locally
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
          <p className="py-12 text-center font-mono text-xs text-muted-foreground">Solving 12×6 biome graph…</p>
        ) : (
          <div className="grid grid-cols-12 gap-1 rounded-md border border-border/70 bg-background/80 p-2 select-none">
            {labels.map((lbl, idx) => {
              const biome = BIOMES[lbl] ?? BIOMES[0]
              const isBroken = brokenCells.has(idx)
              const inBlast = blastRadius.has(idx)
              return (
                <button
                  key={idx}
                  type="button"
                  onPointerDown={() => {
                    draggingRef.current = true
                    paintCell(idx)
                  }}
                  onPointerEnter={() => {
                    if (draggingRef.current) paintCell(idx)
                  }}
                  title={`cell ${idx}: ${biome.name} (click/drag to paint ${BIOMES[brush]!.name})`}
                  className={cn(
                    "relative flex aspect-square items-center justify-center rounded-[4px] border font-mono text-xs transition-all hover:scale-105",
                    isBroken
                      ? "z-10 border-destructive ring-2 ring-destructive/75"
                      : inBlast
                        ? "z-10 border-primary ring-2 ring-primary/75"
                        : "border-black/25",
                  )}
                  style={{ background: biome.fill }}
                >
                  <span className="text-white/85 drop-shadow-xs">{biome.glyph}</span>
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {violations > 0 ? (
              <Chip tone="destructive" size="xs">
                {violations} rule {violations === 1 ? "violation" : "violations"} — hit Repair locally
              </Chip>
            ) : lastRepair?.status === "repaired" ? (
              <Chip tone="success" size="xs">
                healed! only {lastRepair.changed} of {MAP_W * MAP_H} tiles modified ({lastRepair.rounds} rounds,{" "}
                {lastRepair.decisions} decisions)
              </Chip>
            ) : (
              <Chip tone="muted" size="xs">
                0 violations · click or drag across tiles to break water ↔ coast ↔ forest ↔ peak
              </Chip>
            )}
          </div>
          {refusalDemo?.status === "refused" ? (
            <Chip tone="warning" size="xs">
              refused: {refusalDemo.reason} ({refusalDemo.decisions} decisions)
            </Chip>
          ) : null}
        </div>
      </div>

      {showCode ? <CodeDrawer code={codeSnippet} /> : null}
    </div>
  )
}

// ─── 4. Offer Exhibit: Game Feel & Procedural World Curves (14 Distributions) ─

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
    label: "forest tree heights",
    useCase: "Mostly saplings, occasional towering ancients (logNormal)",
    p1Label: "median height μ",
    p1Min: 0.1,
    p1Max: 1.6,
    p1Step: 0.1,
    p1Default: 0.6,
    p2Label: "variety σ",
    p2Min: 0.15,
    p2Max: 0.9,
    p2Step: 0.05,
    p2Default: 0.45,
    makeSpec: (a, b) => ({ type: "logNormal", mean: a, stddev: b }),
  },
  normal: {
    label: "weapon damage roll",
    useCase: "Crisp bell-curve spread around base attack (normal)",
    p1Label: "base damage",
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
    label: "loot quality skew",
    useCase: "Continuous 0..1 item quality biased toward common or mythic (beta)",
    p1Label: "high-tier pull α",
    p1Min: 0.5,
    p1Max: 10,
    p1Step: 0.5,
    p1Default: 2.0,
    p2Label: "low-tier pull β",
    p2Min: 0.5,
    p2Max: 12,
    p2Step: 0.5,
    p2Default: 6.0,
    makeSpec: (a, b) => ({ type: "beta", alpha: a, beta: b }),
  },
  gamma: {
    label: "boss encounter pacing",
    useCase: "Wait time until rare events without feeling flat (gamma)",
    p1Label: "tension shape k",
    p1Min: 0.5,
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
    label: "enemy wave clusters",
    useCase: "Bursty natural spawn counts per room or wave (poisson)",
    p1Label: "avg spawns λ",
    p1Min: 1,
    p1Max: 18,
    p1Step: 0.5,
    p1Default: 5.5,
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
      const previewSamples = draws.slice(0, 22).map((v) => Math.max(0.08, Math.min(1, (v - lo) / span)))
      return { bins, maxBin, lo, hi, mean, p50, p95, previewSamples }
    } finally {
      rng.close()
    }
  }, [engine, preset, p1, p2, seed])

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <ChipGroup
          aria-label="Game curve preset"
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
        {/* Visual procedural skyline preview when viewing Forest Tree Heights! */}
        {kind === "logNormal" && stats ? (
          <svg viewBox="0 0 440 76" className="h-20 w-full select-none rounded-md border border-border/70 bg-background/80" aria-label="Procedural forest heights sampled from LogNormal">
            <line x1="0" y1="68" x2="440" y2="68" className="stroke-border" />
            {stats.previewSamples.map((norm, i) => {
              const x = 14 + i * 19.5
              const h = 12 + norm * 52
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
        ) : null}

        <div className="rounded-md border border-border/70 bg-background/70 p-3">
          {stats ? (
            <>
              <svg viewBox="0 0 360 100" className="h-28 w-full select-none" aria-label="Distribution curve">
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
                  median <strong className="text-foreground">{stats.p50.toFixed(1)}</strong> · top 5%{" "}
                  <strong className="text-foreground">{stats.p95.toFixed(1)}</strong>
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-28 items-center justify-center font-mono text-xs text-muted-foreground">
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

// ─── 5. Offer Exhibit: Blended Markov Forge + Pity-Timer Loot Simulator ──────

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

  // Pity-timer weighted loot state
  const [pityEnabled, setPityEnabled] = useState(true)
  const [pulls, setPulls] = useState<string[]>([])
  const [legendaryBonus, setLegendaryBonus] = useState(0)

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
      setPulls((prev) => [hit, ...prev].slice(0, 12))
      if (hit === "legendary") setLegendaryBonus(0)
      else if (pityEnabled) setLegendaryBonus((b) => b + 6)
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
          <ChipGroupItem value="markov">blended place-name forge</ChipGroupItem>
          <ChipGroupItem value="loot">pity-timer loot table</ChipGroupItem>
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
                pull drop
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setPulls([])
                  setLegendaryBonus(0)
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
              <span className="text-foreground">Nordic ({100 - blend}%)</span>
              <span className="text-foreground">Celtic ({blend}%)</span>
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
            {generated.map((item) => (
              <div
                key={item.name}
                className="flex flex-col justify-between rounded-md border border-border/80 bg-background/70 px-2.5 py-2 font-mono"
              >
                <span className="text-xs font-medium capitalize text-foreground">{item.name}</span>
                <span className="mt-1 text-[10px] tabular-nums text-muted-foreground">
                  ppl {Number.isFinite(item.perplexity) ? item.perplexity.toFixed(1) : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <div className="grid gap-2 sm:grid-cols-4">
            {(["common", "uncommon", "rare", "legendary"] as const).map((tier) => {
              const p = lootProbs[tier] ?? 0
              return (
                <div
                  key={tier}
                  className={cn(
                    "space-y-1.5 rounded-md border p-2.5 font-mono",
                    tier === "legendary" ? "border-primary/60 bg-primary/8" : "border-border/80 bg-background/70",
                  )}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-foreground">{tier}</span>
                    <span className="tabular-nums text-muted-foreground">{formatPct(p)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${p * 100}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="text-muted-foreground">recent pulls:</span>
            {pulls.length === 0 ? (
              <span className="text-muted-foreground">click &quot;pull drop&quot; to watch Weighted.adjust() ramp legendary odds</span>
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
