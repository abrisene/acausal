import { useEffect, useMemo, useState } from "react"
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CompassIcon,
  DicesIcon,
  GitForkIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  SparklesIcon,
  WrenchIcon,
} from "lucide-react"
import { Button } from "@workspace/ui/components/sigil-button"
import { Chip, ChipGroup, ChipGroupItem } from "@workspace/ui/components/chip"
import { Slider } from "@workspace/ui/components/slider"
import { cn } from "@workspace/ui/lib/utils"
import { ensureEngine, type AcausalEngine } from "@/lib/engine"
import { ENCOUNTER_MODEL } from "@/components/live-workbench"
import type { DistributionSpec, NetworkRepair, NetworkSolution, NetworkSpec } from "acausal"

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

// ─── 1. Hero Proof: Visual Causal Factor Graph (Exact Conditioning) ──────────

export function CausalGraphExhibit() {
  const { engine, error } = useAcausalEngine()
  const [evidence, setEvidence] = useState<Record<string, string>>({ encounter: "smugglers" })
  const [forbidStormPatrol, setForbidStormPatrol] = useState(true)
  const [seed, setSeed] = useState(42)

  const result = useMemo(() => {
    if (!engine) return null
    const desc = forbidStormPatrol
      ? ENCOUNTER_MODEL
      : { ...ENCOUNTER_MODEL, constraints: [] }
    const model = new engine.Model(desc)
    try {
      const posteriors: Record<string, Record<string, number>> = {}
      for (const v of desc.variables) {
        posteriors[v.id] = model.posterior(v.id, evidence).probabilities
      }
      const rng = new engine.Rng(seed)
      const samples: Array<Record<string, string>> = []
      try {
        for (let i = 0; i < 3; i++) {
          samples.push(model.sample(rng, evidence))
        }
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
  }, [engine, evidence, forbidStormPatrol, seed])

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

  const weatherPinned = evidence.weather
  const terrainPinned = evidence.terrain
  const encounterPinned = evidence.encounter
  const stormProb = result?.posteriors?.weather?.storm ?? 0
  const patrolProb = result?.posteriors?.encounter?.patrol ?? 0

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
          <SparklesIcon className="size-3.5 text-primary" />
          <span>Exact variable elimination</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setForbidStormPatrol((v) => !v)}
            className={cn(
              "rounded border px-2 py-0.5 font-mono text-[11px] transition-colors",
              forbidStormPatrol
                ? "border-destructive/50 bg-destructive/10 text-destructive"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {forbidStormPatrol ? "forbid(storm + patrol): on" : "forbid(storm + patrol): off"}
          </button>
          <Button variant="outline" size="xs" onClick={() => setSeed((s) => s + 1)}>
            <DicesIcon className="size-3" />
            seed {seed}
          </Button>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Causal DAG diagram */}
        <svg viewBox="0 0 540 82" className="h-20 w-full select-none" aria-label="Causal factor graph">
          <defs>
            <marker id="ac-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 7 4 L 0 7 z" className="fill-muted-foreground/70" />
            </marker>
          </defs>
          {/* Directed edges */}
          <path
            d="M 122 30 C 175 30, 185 44, 214 44"
            fill="none"
            className="stroke-muted-foreground/60"
            strokeWidth="1.5"
            markerEnd="url(#ac-arrow)"
          />
          <path
            d="M 326 44 C 355 44, 365 44, 412 44"
            fill="none"
            className="stroke-muted-foreground/60"
            strokeWidth="1.5"
            markerEnd="url(#ac-arrow)"
          />
          {/* Direct weather -> encounter causal arc */}
          <path
            d="M 122 24 C 210 6, 330 6, 412 28"
            fill="none"
            className={forbidStormPatrol ? "stroke-destructive/80" : "stroke-muted-foreground/40"}
            strokeWidth={forbidStormPatrol ? 1.75 : 1.25}
            strokeDasharray={forbidStormPatrol ? "4 3" : undefined}
            markerEnd="url(#ac-arrow)"
          />
          {forbidStormPatrol ? (
            <text
              x="268"
              y="13"
              textAnchor="middle"
              className="fill-destructive font-mono text-[10px]"
            >
              forbid(storm + patrol)
            </text>
          ) : null}

          {/* Nodes */}
          {[
            { id: "weather", x: 16, y: 18, pinned: weatherPinned, sub: `storm ${formatPct(stormProb)}` },
            { id: "terrain", x: 218, y: 26, pinned: terrainPinned, sub: terrainPinned ?? "inferred" },
            { id: "encounter", x: 418, y: 18, pinned: encounterPinned, sub: `patrol ${formatPct(patrolProb)}` },
          ].map((n) => (
            <g key={n.id} transform={`translate(${n.x}, ${n.y})`}>
              <rect
                width="106"
                height="46"
                rx="7"
                className={cn(
                  "stroke-[1.5]",
                  n.pinned
                    ? "fill-primary/15 stroke-primary"
                    : "fill-muted/40 stroke-border",
                )}
              />
              <text x="53" y="20" textAnchor="middle" className="fill-foreground font-mono text-[11px] font-medium">
                {n.id}
              </text>
              <text
                x="53"
                y="35"
                textAnchor="middle"
                className={cn(
                  "font-mono text-[9.5px]",
                  n.pinned ? "fill-primary" : "fill-muted-foreground",
                )}
              >
                {n.pinned ? `pin: ${n.pinned}` : n.sub}
              </text>
            </g>
          ))}
        </svg>

        {error ? (
          <p className="font-mono text-xs text-destructive">WASM error: {error}</p>
        ) : !result ? (
          <p className="font-mono text-xs text-muted-foreground">Loading acausal.wasm…</p>
        ) : result.impossible ? (
          <div className="flex items-center justify-between rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 font-mono text-xs text-destructive">
            <span>Zero-probability evidence: {result.message}</span>
            <Button size="xs" variant="outline" onClick={() => setEvidence({})}>
              clear pins
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {ENCOUNTER_MODEL.variables.map((v) => {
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
                          unpin ×
                        </button>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">click to pin</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {v.domain.map((val) => {
                        const p = probs[val] ?? 0
                        const isPinned = pinned === val
                        const blocked = p === 0 && !isPinned
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => toggleEvidence(v.id, val)}
                            className={cn(
                              "w-full rounded px-2 py-1 text-left font-mono text-[11px] transition-colors",
                              isPinned
                                ? "bg-primary/15 ring-1 ring-primary"
                                : "hover:bg-muted/70",
                              blocked && "opacity-45",
                            )}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className={isPinned ? "font-medium text-foreground" : "text-foreground/90"}>
                                {val}
                              </span>
                              <span className="tabular-nums text-muted-foreground">{formatPct(p)}</span>
                            </div>
                            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all duration-200",
                                  isPinned ? "bg-primary" : "bg-primary/65",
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

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 font-mono text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">draws:</span>
                {result.samples.map((s, idx) => (
                  <span
                    key={idx}
                    className="rounded border border-border bg-muted/40 px-2 py-0.5 text-foreground/90"
                  >
                    {s.weather} · {s.terrain} · {s.encounter}
                  </span>
                ))}
              </div>
              {Object.keys(evidence).length > 0 ? (
                <button
                  type="button"
                  onClick={() => setEvidence({})}
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  clear pins
                </button>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ─── 2. Offer Exhibit: Click-to-Break & Local Repair Biome Graph ─────────────

const BIOMES = [
  { name: "water", short: "W", color: "var(--chart-2)" },
  { name: "coast", short: "C", color: "var(--chart-4)" },
  { name: "forest", short: "F", color: "var(--chart-3)" },
  { name: "peak", short: "P", color: "var(--chart-1)" },
] as const

const GRID_W = 8
const GRID_H = 5

function buildBiomeSpec(): NetworkSpec {
  const n = GRID_W * GRID_H
  const edges: Array<Array<[number, number]>> = Array.from({ length: n }, () => [])
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const i = y * GRID_W + x
      if (x + 1 < GRID_W) edges[i]!.push([i + 1, 0])
      if (x > 0) edges[i]!.push([i - 1, 0])
      if (y + 1 < GRID_H) edges[i]!.push([i + GRID_W, 0])
      if (y > 0) edges[i]!.push([i - GRID_W, 0])
    }
  }
  // 0=water, 1=coast, 2=forest, 3=peak
  // Hard rules: water never touches forest or peak (0); coast never touches peak (0).
  // So elevation transitions strictly: water <-> coast <-> forest <-> peak!
  const pairTable = [
    // water -> [w, c, f, p]
    6, 4, 0, 0,
    // coast -> [w, c, f, p]
    4, 3, 5, 0,
    // forest -> [w, c, f, p]
    0, 5, 6, 4,
    // peak -> [w, c, f, p]
    0, 0, 4, 5,
  ]
  const unary: Array<Array<[number, number]>> = Array.from({ length: n }, () => [
    [0, 1],
    [1, 1],
    [2, 1.3],
    [3, 1],
  ])
  const allNodes = Array.from({ length: n }, (_, i) => i)
  return {
    labels: 4,
    edges,
    tables: [pairTable],
    unary,
    counts: [
      { nodes: allNodes, labels: [0], min: 6, max: 14 },
      { nodes: allNodes, labels: [3], min: 5, max: 12 },
    ],
  }
}

const BIOME_SPEC = buildBiomeSpec()

export function NetworkRepairExhibit() {
  const { engine } = useAcausalEngine()
  const [seed, setSeed] = useState(11)
  const [brush, setBrush] = useState<number>(3) // Peak brush by default so clicking Water immediately breaks it!
  const [labels, setLabels] = useState<number[] | null>(null)
  const [blastRadius, setBlastRadius] = useState<Set<number>>(new Set())
  const [lastRepair, setLastRepair] = useState<NetworkRepair | null>(null)
  const [refusalDemo, setRefusalDemo] = useState<NetworkSolution | null>(null)

  useEffect(() => {
    if (!engine) return
    const sol = engine.networkSolve(BIOME_SPEC, seed, { maxDecisions: 4000, maxBacktracks: 400 })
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
    if (!labels) return
    const next = [...labels]
    next[idx] = brush
    setLabels(next)
    setBlastRadius(new Set())
    setLastRepair(null)
    setRefusalDemo(null)
  }

  function runRepair() {
    if (!engine || !labels) return
    const before = labels
    const rep = engine.networkRepair(BIOME_SPEC, labels, seed + 101, {
      maxRadius: 4,
      maxDecisions: 4000,
      maxBacktracks: 400,
      maxRounds: 24,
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

  function runTightBudget() {
    if (!engine) return
    const sol = engine.networkSolve(BIOME_SPEC, seed + 77, { maxDecisions: 5, maxBacktracks: 1 })
    setRefusalDemo(sol)
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11px] text-muted-foreground">brush:</span>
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
              <span className="size-2 rounded-full" style={{ background: b.color }} />
              {b.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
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
          <Button size="xs" variant="ghost" onClick={runTightBudget} title="Solve with maxDecisions: 5">
            <ShieldAlertIcon className="size-3" />
            tight budget
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {!labels ? (
          <p className="font-mono text-xs text-muted-foreground">Solving biome graph…</p>
        ) : (
          <div className="grid grid-cols-8 gap-1.5">
            {labels.map((lbl, idx) => {
              const biome = BIOMES[lbl] ?? BIOMES[0]
              const isBroken = brokenCells.has(idx)
              const inBlast = blastRadius.has(idx)
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => paintCell(idx)}
                  title={`cell ${idx}: ${biome.name} (click to paint ${BIOMES[brush]!.name})`}
                  className={cn(
                    "relative flex aspect-[1.35] flex-col items-center justify-center rounded-md border font-mono text-[11px] font-medium transition-all hover:scale-[1.03]",
                    isBroken
                      ? "border-destructive ring-2 ring-destructive/60"
                      : inBlast
                        ? "border-primary ring-2 ring-primary/60"
                        : "border-border/70",
                  )}
                  style={{
                    background: `color-mix(in oklch, ${biome.color} 26%, var(--background))`,
                  }}
                >
                  <span className="text-foreground">{biome.short}</span>
                  <span className="text-[9px] text-muted-foreground">{biome.name}</span>
                  {isBroken ? (
                    <span className="absolute top-1 right-1 size-1.5 rounded-full bg-destructive" />
                  ) : inBlast ? (
                    <span className="absolute top-1 right-1 size-1.5 rounded-full bg-primary" />
                  ) : null}
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {violations > 0 ? (
              <Chip tone="destructive" size="xs">
                {violations} rule {violations === 1 ? "violation" : "violations"} — click Repair locally
              </Chip>
            ) : lastRepair?.status === "repaired" ? (
              <Chip tone="success" size="xs">
                repaired · {lastRepair.changed} of {GRID_W * GRID_H} cells touched ({lastRepair.rounds}{" "}
                {lastRepair.rounds === 1 ? "round" : "rounds"}, {lastRepair.decisions} decisions)
              </Chip>
            ) : (
              <Chip tone="muted" size="xs">
                0 violations · click any cell to break elevation rule (water ↔ coast ↔ forest ↔ peak)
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
    </div>
  )
}

// ─── 3. Offer Exhibit: Stateless Counter Coordinate Field ────────────────────

const FIELD_W = 24
const FIELD_H = 10

function tileForHeight(h: number): { color: string; label: string; glyph?: string } {
  if (h < 0.22) return { color: "var(--chart-2)", label: "deep" }
  if (h < 0.36) return { color: "color-mix(in oklch, var(--chart-2) 55%, var(--chart-4))", label: "shallows" }
  if (h < 0.66) return { color: "var(--chart-3)", label: "plains" }
  if (h < 0.84) return { color: "var(--chart-4)", label: "highland" }
  return { color: "var(--chart-1)", label: "ridge", glyph: "▲" }
}

export function CounterFieldExhibit() {
  const { engine } = useAcausalEngine()
  const [seed, setSeed] = useState(7)
  const [origin, setOrigin] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [hovered, setHovered] = useState<{ x: number; y: number } | null>(null)

  const cells = useMemo(() => {
    if (!engine) return []
    const out: Array<{
      x: number
      y: number
      unit: number
      word: number
      poi: boolean
    }> = []
    for (let dy = 0; dy < FIELD_H; dy++) {
      for (let dx = 0; dx < FIELD_W; dx++) {
        const x = origin.x + dx
        const y = origin.y + dy
        // Smooth-ish value noise from 2x2 coarse corners + fine detail, all stateless via counterUnit!
        const cx = Math.floor(x / 3)
        const cy = Math.floor(y / 3)
        const fx = ((x % 3) + 3) % 3 / 3
        const fy = ((y % 3) + 3) % 3 / 3
        const h00 = engine.counterUnit(seed, [cx, cy, 0])
        const h10 = engine.counterUnit(seed, [cx + 1, cy, 0])
        const h01 = engine.counterUnit(seed, [cx, cy + 1, 0])
        const h11 = engine.counterUnit(seed, [cx + 1, cy + 1, 0])
        const top = h00 * (1 - fx) + h10 * fx
        const bot = h01 * (1 - fx) + h11 * fx
        const coarse = top * (1 - fy) + bot * fy
        const detail = engine.counterUnit(seed, [x, y, 1])
        const unit = coarse * 0.72 + detail * 0.28
        const word = engine.counterWord(seed, [x, y, 1])
        const poi = engine.counterUnit(seed, [x, y, 99]) > 0.965
        out.push({ x, y, unit, word, poi })
      }
    }
    return out
  }, [engine, seed, origin])

  const inspected = useMemo(() => {
    const target = hovered ?? { x: origin.x + 12, y: origin.y + 5 }
    return cells.find((c) => c.x === target.x && c.y === target.y) ?? null
  }, [cells, hovered, origin])

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <CompassIcon className="size-3.5 text-primary" />
          <span>
            origin ({origin.x}, {origin.y})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button size="icon-xs" variant="outline" aria-label="Pan west" onClick={() => setOrigin((o) => ({ x: o.x - 4, y: o.y }))}>
            <ArrowLeftIcon className="size-3" />
          </Button>
          <Button size="icon-xs" variant="outline" aria-label="Pan north" onClick={() => setOrigin((o) => ({ x: o.x, y: o.y - 3 }))}>
            <ArrowUpIcon className="size-3" />
          </Button>
          <Button size="icon-xs" variant="outline" aria-label="Pan south" onClick={() => setOrigin((o) => ({ x: o.x, y: o.y + 3 }))}>
            <ArrowDownIcon className="size-3" />
          </Button>
          <Button size="icon-xs" variant="outline" aria-label="Pan east" onClick={() => setOrigin((o) => ({ x: o.x + 4, y: o.y }))}>
            <ArrowRightIcon className="size-3" />
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              setOrigin((o) => (o.x === 0 && o.y === 0 ? { x: 1024, y: -400 } : { x: 0, y: 0 }))
            }
          >
            {origin.x === 0 && origin.y === 0 ? "jump (1024, -400)" : "return (0, 0)"}
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setSeed((s) => s + 1)}>
            <DicesIcon className="size-3" />
            seed {seed}
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div
          className="grid gap-[2px] rounded-md border border-border/70 bg-border/40 p-1"
          style={{ gridTemplateColumns: `repeat(${FIELD_W}, minmax(0, 1fr))` }}
          onMouseLeave={() => setHovered(null)}
        >
          {cells.map((c) => {
            const tile = tileForHeight(c.unit)
            const active = inspected?.x === c.x && inspected?.y === c.y
            return (
              <div
                key={`${c.x},${c.y}`}
                onMouseEnter={() => setHovered({ x: c.x, y: c.y })}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-[2px] font-mono text-[9px] select-none transition-transform",
                  active && "z-10 scale-125 ring-1 ring-foreground",
                )}
                style={{
                  background: `color-mix(in oklch, ${tile.color} ${Math.round(28 + c.unit * 48)}%, var(--background))`,
                }}
              >
                {c.poi ? <span className="text-foreground">✦</span> : null}
              </div>
            )
          })}
        </div>

        {inspected ? (
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
            <span>
              counterWord({seed}, [{inspected.x}, {inspected.y}, 1]) ={" "}
              <strong className="text-foreground">0x{(inspected.word >>> 0).toString(16).padStart(8, "0")}</strong>
            </span>
            <span className="tabular-nums">
              elev {inspected.unit.toFixed(3)} · {tileForHeight(inspected.unit).label}
              {inspected.poi ? " · poi" : ""}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

// ─── 4. Offer Exhibit: 14 Distributions + Forkable Rng Snapshot ──────────────

type DistKind = "beta" | "normal" | "gamma" | "poisson" | "weibull" | "logNormal"

const DIST_PRESETS: Record<
  DistKind,
  {
    label: string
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
  beta: {
    label: "beta",
    p1Label: "α",
    p1Min: 0.4,
    p1Max: 8,
    p1Step: 0.2,
    p1Default: 2.0,
    p2Label: "β",
    p2Min: 0.4,
    p2Max: 8,
    p2Step: 0.2,
    p2Default: 5.0,
    makeSpec: (a, b) => ({ type: "beta", alpha: a, beta: b }),
  },
  normal: {
    label: "normal",
    p1Label: "mean",
    p1Min: -5,
    p1Max: 15,
    p1Step: 0.5,
    p1Default: 5,
    p2Label: "stddev",
    p2Min: 0.5,
    p2Max: 5,
    p2Step: 0.25,
    p2Default: 2,
    makeSpec: (a, b) => ({ type: "normal", mean: a, stddev: b }),
  },
  gamma: {
    label: "gamma",
    p1Label: "shape",
    p1Min: 0.5,
    p1Max: 9,
    p1Step: 0.25,
    p1Default: 2.5,
    p2Label: "scale",
    p2Min: 0.5,
    p2Max: 4,
    p2Step: 0.25,
    p2Default: 1.5,
    makeSpec: (a, b) => ({ type: "gamma", shape: a, scale: b }),
  },
  poisson: {
    label: "poisson",
    p1Label: "rate λ",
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
  weibull: {
    label: "weibull",
    p1Label: "shape",
    p1Min: 0.6,
    p1Max: 5,
    p1Step: 0.2,
    p1Default: 1.8,
    p2Label: "scale",
    p2Min: 0.5,
    p2Max: 4,
    p2Step: 0.25,
    p2Default: 2.0,
    makeSpec: (a, b) => ({ type: "weibull", shape: a, scale: b, location: 0 }),
  },
  logNormal: {
    label: "logNormal",
    p1Label: "μ",
    p1Min: -1,
    p1Max: 2,
    p1Step: 0.1,
    p1Default: 0.2,
    p2Label: "σ",
    p2Min: 0.15,
    p2Max: 1.2,
    p2Step: 0.05,
    p2Default: 0.55,
    makeSpec: (a, b) => ({ type: "logNormal", mean: a, stddev: b }),
  },
}

export function DistributionLabExhibit() {
  const { engine } = useAcausalEngine()
  const [kind, setKind] = useState<DistKind>("beta")
  const [p1, setP1] = useState(DIST_PRESETS.beta.p1Default)
  const [p2, setP2] = useState(DIST_PRESETS.beta.p2Default)
  const [seed, setSeed] = useState(42)

  function selectKind(next: DistKind) {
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
      const snap = rng.snapshot()
      const clone = engine.Rng.fromState(snap)
      let forkA: number[] = []
      let forkB: number[] = []
      try {
        forkA = [rng.float(0, 1), rng.float(0, 1), rng.float(0, 1)]
        forkB = [clone.float(0, 1), clone.float(0, 1), clone.float(0, 1)]
      } finally {
        clone.close()
      }
      const sorted = [...draws].sort((a, b) => a - b)
      const lo = sorted[Math.floor(sorted.length * 0.01)]!
      const hi = sorted[Math.floor(sorted.length * 0.99)]!
      const span = Math.max(hi - lo, 1e-6)
      const binCount = 32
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
      const snapHex = Array.from(snap.slice(0, 8))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
      const forkMatch = forkA.every((v, i) => v === forkB[i])
      return { bins, maxBin, lo, hi, mean, p50, p95, snapBytes: snap.length, snapHex, forkA, forkMatch }
    } finally {
      rng.close()
    }
  }, [engine, preset, p1, p2, seed])

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <ChipGroup
          aria-label="Distribution"
          size="xs"
          value={[kind]}
          onValueChange={(v) => v[0] && selectKind(v[0] as DistKind)}
        >
          {(Object.keys(DIST_PRESETS) as DistKind[]).map((k) => (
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
        {/* Live 32-bin histogram */}
        <div className="rounded-md border border-border/70 bg-background/60 p-3">
          {stats ? (
            <>
              <div className="flex h-32 items-end gap-[3px]">
                {stats.bins.map((count, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-xs bg-primary/80 transition-all duration-150"
                    style={{ height: `${Math.max(2, (count / stats.maxBin) * 100)}%` }}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-muted-foreground tabular-nums">
                <span>{stats.lo.toFixed(2)}</span>
                <span>
                  mean <strong className="text-foreground">{stats.mean.toFixed(2)}</strong> · p50{" "}
                  <strong className="text-foreground">{stats.p50.toFixed(2)}</strong> · p95{" "}
                  <strong className="text-foreground">{stats.p95.toFixed(2)}</strong> (2,400 draws)
                </span>
                <span>{stats.hi.toFixed(2)}</span>
              </div>
            </>
          ) : (
            <div className="flex h-32 items-center justify-center font-mono text-xs text-muted-foreground">
              Sampling in WASM…
            </div>
          )}
        </div>

        {/* Sliders */}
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

        {stats ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <GitForkIcon className="size-3 text-primary" />
              snapshot: <code className="text-foreground">{stats.snapHex}…</code> ({stats.snapBytes}B)
            </span>
            <span className="tabular-nums">
              fork replay:{" "}
              <strong className="text-success-text">{stats.forkMatch ? "byte-identical" : "drift"}</strong> (
              {stats.forkA.map((v) => v.toFixed(3)).join(", ")})
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

// ─── 5. Offer Exhibit: Blended Markov Lexicon Forge ──────────────────────────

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

export function MarkovBlendExhibit() {
  const { engine } = useAcausalEngine()
  const [blend, setBlend] = useState(50) // 0 = Nordic, 100 = Celtic
  const [seed, setSeed] = useState(9)

  const generated = useMemo(() => {
    if (!engine) return []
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
      for (let i = 0; i < 40 && out.length < 10; i++) {
        const seq = blended.generate(rng, { min: 4, max: 9, maxAttempts: 24 })
        const name = seq.join("")
        if (name.length >= 4 && !seen.has(name)) {
          seen.add(name)
          const score = blended.score(seq)
          out.push({ name, perplexity: score.perplexity })
        }
      }
      return out
    } finally {
      rng.close()
      blended.close()
      a.close()
      b.close()
    }
  }, [engine, blend, seed])

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <span className="font-mono text-[11px] text-muted-foreground">
          Markov.blend([nordic: {100 - blend}%, celtic: {blend}%])
        </span>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="ghost" onClick={() => setBlend(50)}>
            <RotateCcwIcon className="size-3" />
            50/50
          </Button>
          <Button size="xs" variant="outline" onClick={() => setSeed((s) => s + 1)}>
            <DicesIcon className="size-3" />
            seed {seed}
          </Button>
        </div>
      </div>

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
    </div>
  )
}
