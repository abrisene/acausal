import { useEffect, useMemo, useState } from "react"
import { DicesIcon, GitForkIcon, PlayIcon, RotateCcwIcon, WrenchIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/sigil-button"
import { Chip } from "@workspace/ui/components/chip"
import { cn } from "@workspace/ui/lib/utils"
import { ensureEngine, type AcausalEngine } from "@/lib/engine"
import type { ModelDescription, NetworkSpec } from "acausal"

function useEngine() {
  const [engine, setEngine] = useState<AcausalEngine | null>(null)
  useEffect(() => {
    ensureEngine().then(setEngine).catch(() => {})
  }, [])
  return engine
}

// ─── 1. Architecture & Ownership Diagram (SVG) ───────────────────────────────

export function ArchitectureDiagram() {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        One Rust core · Zero third-party dependencies · Three identical targets
      </div>
      <svg viewBox="0 0 680 185" className="h-44 w-full select-none rounded-md border border-border/60 bg-background/80" aria-label="Acausal architecture diagram">
        {/* Core box */}
        <rect x="20" y="24" width="215" height="136" rx="10" className="fill-primary/12 stroke-primary" strokeWidth="1.5" />
        <text x="127" y="48" textAnchor="middle" className="fill-primary font-mono text-[12px] font-semibold">
          acausal (Rust core)
        </text>
        <text x="127" y="66" textAnchor="middle" className="fill-muted-foreground font-mono text-[9.5px]">
          0 external crates · deterministic
        </text>
        {[
          "Rng (MT19937) + 14 dists",
          "Weighted · Markov · Model",
          "Counter (lowbias32)",
          "Network + PairStats",
        ].map((line, i) => (
          <text key={line} x="36" y={90 + i * 17} className="fill-foreground font-mono text-[10.5px]">
            • {line}
          </text>
        ))}

        {/* Arrow Core -> ABI */}
        <line x1="235" y1="92" x2="286" y2="92" className="stroke-primary/70" strokeWidth="1.8" />
        <polygon points="284,87 294,92 284,97" className="fill-primary/70" />

        {/* Binary ABI box */}
        <rect x="294" y="46" width="128" height="92" rx="10" className="fill-muted/50 stroke-border" strokeWidth="1.4" />
        <text x="358" y="76" textAnchor="middle" className="fill-foreground font-mono text-[11.5px] font-medium">
          Binary ABI v2
        </text>
        <text x="358" y="96" textAnchor="middle" className="fill-muted-foreground font-mono text-[9.5px]">
          explicit handles
        </text>
        <text x="358" y="112" textAnchor="middle" className="fill-muted-foreground font-mono text-[9.5px]">
          using / with cleanup
        </text>
        <text x="358" y="127" textAnchor="middle" className="fill-muted-foreground font-mono text-[9.5px]">
          typed refusals
        </text>

        {/* Arrows ABI -> Targets */}
        {[44, 92, 140].map((y) => (
          <g key={y}>
            <path d={`M 422 92 C 446 92, 448 ${y}, 474 ${y}`} fill="none" className="stroke-muted-foreground/70" strokeWidth="1.5" />
            <polygon points={`472,${y - 4} 480,${y} 472,${y + 4}`} className="fill-muted-foreground/70" />
          </g>
        ))}

        {/* Target boxes */}
        {[
          { y: 24, title: "Rust crate", sub: "native zero-copy API" },
          { y: 72, title: "JavaScript / TS", sub: "WebAssembly (browser + Node)" },
          { y: 120, title: "Python 3.11+", sub: "native cdylib + ctypes" },
        ].map((t) => (
          <g key={t.title} transform={`translate(482, ${t.y})`}>
            <rect width="178" height="40" rx="8" className="fill-card stroke-border" strokeWidth="1.2" />
            <text x="12" y="18" className="fill-foreground font-mono text-[11px] font-medium">
              {t.title}
            </text>
            <text x="12" y="32" className="fill-muted-foreground font-mono text-[9.5px]">
              {t.sub}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

// ─── 2. Interactive Diagram: Stateful Rng Stream vs Stateless Counter ────────

export function StreamVsCounterDiagram() {
  const engine = useEngine()
  const [stepCount, setStepCount] = useState(3)
  const [clickedCoords, setClickedCoords] = useState<Array<[number, number]>>([
    [4, 2],
    [0, 1],
    [4, 2],
  ])

  const streamDraws = useMemo(() => {
    if (!engine) return []
    const rng = new engine.Rng(42)
    const out: number[] = []
    try {
      for (let i = 0; i < stepCount; i++) out.push(Number(rng.int(1, 99)))
      return out
    } finally {
      rng.close()
    }
  }, [engine, stepCount])

  const coordResults = useMemo(() => {
    if (!engine) return []
    return clickedCoords.map(([x, y]) => {
      const w = engine.counterWord(42, [x >>> 0, y >>> 0])
      const u = engine.counterUnit(42, [x >>> 0, y >>> 0]) / 16777216
      return { x, y, hex: `0x${(w >>> 0).toString(16).padStart(8, "0")}`, val: Math.floor(u * 99) + 1 }
    })
  }, [engine, clickedCoords])

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Stateful Rng */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium text-primary">Rng — Sequential Stream</span>
          <div className="flex items-center gap-1.5">
            <Button size="xs" variant="outline" onClick={() => setStepCount((n) => Math.min(8, n + 1))}>
              <PlayIcon className="size-3" />
              step next
            </Button>
            <Button size="xs" variant="ghost" onClick={() => setStepCount(1)}>
              <RotateCcwIcon className="size-3" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Each draw advances an internal cursor (<code className="font-mono text-foreground">uses = {stepCount}</code>).
          Order matters — great for sequential simulations, replays, and branching with{" "}
          <code className="font-mono text-foreground">clone()</code>.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-border/70 bg-background/80 p-3 font-mono text-xs">
          {streamDraws.map((v, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className="rounded border border-primary/50 bg-primary/12 px-2 py-1 text-center">
                <div className="text-[9px] text-muted-foreground">#{i}</div>
                <div className="font-medium tabular-nums text-foreground">{v}</div>
              </div>
              {i < streamDraws.length - 1 ? <span className="text-muted-foreground">→</span> : null}
            </div>
          ))}
        </div>
      </div>

      {/* Stateless Counter */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium text-primary">Counter — Stateless O(1) Hash</span>
          <Button size="xs" variant="ghost" onClick={() => setClickedCoords([[4, 2]])}>
            clear log
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Click any coordinate in any order. Calling <code className="font-mono text-foreground">(4, 2)</code> twice
          always returns the exact same hash — zero cursor, safe across threads or chunks.
        </p>
        <div className="grid grid-cols-5 gap-1 rounded-md border border-border/70 bg-background/80 p-2 font-mono text-[10px]">
          {Array.from({ length: 15 }, (_, idx) => {
            const x = idx % 5
            const y = Math.floor(idx / 5)
            const u = engine ? engine.counterUnit(42, [x, y]) / 16777216 : 0
            const val = Math.floor(u * 99) + 1
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setClickedCoords((prev) => [...prev.slice(-4), [x, y]])}
                className="rounded border border-border/70 bg-card px-1.5 py-1 text-center hover:border-primary"
              >
                <div className="text-[9px] text-muted-foreground">
                  ({x},{y})
                </div>
                <div className="font-medium tabular-nums text-foreground">{val}</div>
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
          {coordResults.map((r, i) => (
            <Chip key={i} size="xs" tone="muted">
              ({r.x},{r.y}) → {r.val} ({r.hex.slice(0, 6)})
            </Chip>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── 3. Interactive Diagram: Classic Bayesian "Explaining Away" (Model) ──────

const WET_GRASS_MODEL: ModelDescription = {
  variables: [
    { id: "rain", domain: ["no", "yes"] },
    { id: "sprinkler", domain: ["off", "on"] },
    { id: "grass", domain: ["dry", "wet"] },
  ],
  tables: [
    { target: "rain", parents: [], rows: [{ given: {}, weights: { no: 80, yes: 20 } }] },
    {
      target: "sprinkler",
      parents: ["rain"],
      rows: [
        { given: { rain: "no" }, weights: { off: 60, on: 40 } },
        { given: { rain: "yes" }, weights: { off: 99, on: 1 } },
      ],
    },
    {
      target: "grass",
      parents: ["rain", "sprinkler"],
      rows: [
        { given: { rain: "no", sprinkler: "off" }, weights: { dry: 100, wet: 0 } },
        { given: { rain: "no", sprinkler: "on" }, weights: { dry: 10, wet: 90 } },
        { given: { rain: "yes", sprinkler: "off" }, weights: { dry: 20, wet: 80 } },
        { given: { rain: "yes", sprinkler: "on" }, weights: { dry: 1, wet: 99 } },
      ],
    },
  ],
}

export function ExplainingAwayDiagram() {
  const engine = useEngine()
  const [evidence, setEvidence] = useState<Record<string, string>>({ grass: "wet" })

  const posteriors = useMemo(() => {
    if (!engine) return null
    const model = new engine.Model(WET_GRASS_MODEL)
    try {
      return {
        rain: model.posterior("rain", evidence).probabilities,
        sprinkler: model.posterior("sprinkler", evidence).probabilities,
        grass: model.posterior("grass", evidence).probabilities,
      }
    } finally {
      model.close()
    }
  }, [engine, evidence])

  const pct = (n: number | undefined) => `${((n ?? 0) * 100).toFixed(1)}%`

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-primary">
          Exact Conditioning: Classic &ldquo;Explaining Away&rdquo; DAG
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant={Object.keys(evidence).length === 0 ? "default" : "outline"} onClick={() => setEvidence({})}>
            1. prior (no evidence)
          </Button>
          <Button size="xs" variant={evidence.grass === "wet" && !evidence.rain ? "default" : "outline"} onClick={() => setEvidence({ grass: "wet" })}>
            2. observe: grass = wet
          </Button>
          <Button size="xs" variant={evidence.grass === "wet" && evidence.rain === "yes" ? "default" : "outline"} onClick={() => setEvidence({ grass: "wet", rain: "yes" })}>
            3. also observe: rain = yes
          </Button>
        </div>
      </div>

      <svg viewBox="0 0 560 175" className="h-44 w-full select-none rounded-md border border-border/60 bg-background/80" aria-label="Rain Sprinkler Wet Grass causal DAG">
        <defs>
          <marker id="dag-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 7 4 L 0 7 z" className="fill-primary/80" />
          </marker>
        </defs>
        {/* Rain -> Sprinkler */}
        <line x1="210" y1="44" x2="344" y2="44" className="stroke-primary/65" strokeWidth="1.6" markerEnd="url(#dag-arr)" />
        {/* Rain -> Grass */}
        <line x1="158" y1="74" x2="248" y2="112" className="stroke-primary/65" strokeWidth="1.6" markerEnd="url(#dag-arr)" />
        {/* Sprinkler -> Grass */}
        <line x1="402" y1="74" x2="312" y2="112" className="stroke-primary/65" strokeWidth="1.6" markerEnd="url(#dag-arr)" />

        {/* Rain node */}
        <g transform="translate(60, 16)">
          <rect
            width="150"
            height="58"
            rx="8"
            className={cn("stroke-[1.5]", evidence.rain ? "fill-primary/15 stroke-primary" : "fill-card stroke-border")}
          />
          <text x="75" y="23" textAnchor="middle" className="fill-foreground font-mono text-[11.5px] font-medium">
            Rain {evidence.rain ? `(pin: ${evidence.rain})` : ""}
          </text>
          <text x="75" y="43" textAnchor="middle" className="fill-primary font-mono text-[12px] font-semibold">
            P(yes) = {pct(posteriors?.rain.yes)}
          </text>
        </g>

        {/* Sprinkler node */}
        <g transform="translate(350, 16)">
          <rect
            width="150"
            height="58"
            rx="8"
            className={cn("stroke-[1.5]", evidence.sprinkler ? "fill-primary/15 stroke-primary" : "fill-card stroke-border")}
          />
          <text x="75" y="23" textAnchor="middle" className="fill-foreground font-mono text-[11.5px] font-medium">
            Sprinkler
          </text>
          <text x="75" y="43" textAnchor="middle" className="fill-primary font-mono text-[12px] font-semibold">
            P(on) = {pct(posteriors?.sprinkler.on)}
          </text>
        </g>

        {/* Wet Grass node */}
        <g transform="translate(205, 110)">
          <rect
            width="150"
            height="52"
            rx="8"
            className={cn("stroke-[1.5]", evidence.grass ? "fill-primary/15 stroke-primary" : "fill-card stroke-border")}
          />
          <text x="75" y="21" textAnchor="middle" className="fill-foreground font-mono text-[11.5px] font-medium">
            Grass {evidence.grass ? `(pin: ${evidence.grass})` : ""}
          </text>
          <text x="75" y="40" textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">
            P(wet) = {pct(posteriors?.grass.wet)}
          </text>
        </g>
      </svg>

      <p className="text-xs text-muted-foreground">
        Watch step 2 → step 3: observing <strong className="text-foreground">wet grass</strong> raises{" "}
        <code className="font-mono text-foreground">P(sprinkler=on)</code> to 64.6%. Then observing{" "}
        <strong className="text-foreground">rain=yes</strong> &ldquo;explains away&rdquo; the wet grass, collapsing{" "}
        <code className="font-mono text-foreground">P(sprinkler=on)</code> all the way down to{" "}
        <strong className="text-foreground">1.2%</strong> — computed exactly in WASM with zero sampling jitter.
      </p>
    </div>
  )
}

// ─── 4. Interactive Diagram: Pairwise Network (sample vs solve vs repair) ────

const RING_SPEC: NetworkSpec = {
  labels: 3,
  edges: [
    [[1, 0], [5, 0], [3, 0]],
    [[0, 0], [2, 0]],
    [[1, 0], [3, 0]],
    [[2, 0], [4, 0], [0, 0]],
    [[3, 0], [5, 0]],
    [[4, 0], [0, 0]],
  ],
  // 3-coloring: identical adjacent labels forbidden (0), distinct labels allowed (10)
  tables: [[0, 10, 10, 10, 0, 10, 10, 10, 0]],
  unary: Array.from({ length: 6 }, () => [
    [0, 10],
    [1, 10],
    [2, 10],
  ]),
}

const NODE_POS: Array<[number, number]> = [
  [120, 42],
  [280, 26],
  [440, 42],
  [440, 134],
  [280, 150],
  [120, 134],
]

const COLOR_LABELS = [
  { name: "amber", fill: "#d97706" },
  { name: "teal", fill: "#0d9488" },
  { name: "indigo", fill: "#6366f1" },
] as const

export function GraphModesDiagram() {
  const engine = useEngine()
  const [seed, setSeed] = useState(5)
  const [labels, setLabels] = useState<number[]>([0, 1, 2, 1, 0, 2])
  const [touched, setTouched] = useState<Set<number>>(new Set())
  const [note, setNote] = useState("Click any node to cycle its color and break a rule, then hit repair()")

  useEffect(() => {
    if (!engine) return
    const sol = engine.networkSolve(RING_SPEC, seed)
    if (sol.status === "solved") {
      setLabels(sol.labels)
      setTouched(new Set())
    }
  }, [engine, seed])

  const violations = useMemo(() => {
    if (!engine) return 0
    return engine.networkViolations(RING_SPEC, labels)
  }, [engine, labels])

  function runRepair() {
    if (!engine) return
    const before = labels
    const rep = engine.networkRepair(RING_SPEC, labels, seed + 55)
    if (rep.status === "repaired") {
      const ch = new Set<number>()
      rep.labels.forEach((v, i) => {
        if (v !== before[i]) ch.add(i)
      })
      setLabels(rep.labels)
      setTouched(ch)
      setNote(`repair() fixed ${violations} violations by touching only ${rep.changed} of 6 nodes (${rep.rounds} round)`)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-primary">
          Pairwise Network: 3-coloring with hard forbid (weight = 0)
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="xs"
            variant={violations > 0 ? "default" : "outline"}
            disabled={violations === 0}
            onClick={runRepair}
          >
            <WrenchIcon className="size-3" />
            repair()
          </Button>
          <Button size="xs" variant="outline" onClick={() => setSeed((s) => s + 1)}>
            <DicesIcon className="size-3" />
            solve(seed {seed})
          </Button>
        </div>
      </div>

      <svg viewBox="0 0 560 176" className="h-44 w-full select-none rounded-md border border-border/60 bg-background/80" aria-label="Interactive 6-node pairwise graph">
        {/* Edges */}
        {RING_SPEC.edges.map((adj, u) =>
          adj
            .filter(([v]) => v > u)
            .map(([v]) => {
              const conflict = labels[u] === labels[v]
              return (
                <line
                  key={`${u}-${v}`}
                  x1={NODE_POS[u]![0]}
                  y1={NODE_POS[u]![1]}
                  x2={NODE_POS[v]![0]}
                  y2={NODE_POS[v]![1]}
                  className={conflict ? "stroke-destructive" : "stroke-border"}
                  strokeWidth={conflict ? 3 : 1.75}
                  strokeDasharray={conflict ? "5 3" : undefined}
                />
              )
            }),
        )}

        {/* Clickable nodes */}
        {NODE_POS.map(([x, y], i) => {
          const c = COLOR_LABELS[labels[i] ?? 0]!
          const isTouched = touched.has(i)
          return (
            <g
              key={i}
              transform={`translate(${x}, ${y})`}
              className="cursor-pointer"
              onClick={() => {
                setLabels((prev) => prev.map((v, idx) => (idx === i ? (v + 1) % 3 : v)))
                setTouched(new Set())
                setNote("Node edited — red dashed edges show pairwise violations.")
              }}
            >
              {isTouched ? <circle r="24" fill="none" className="stroke-primary" strokeWidth="2" strokeDasharray="3 3" /> : null}
              <circle r="19" fill={c.fill} stroke="#111318" strokeWidth="2" />
              <text y="4" textAnchor="middle" fill="#ffffff" className="font-mono text-[11px] font-semibold">
                n{i}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
        <span className="text-muted-foreground">{note}</span>
        <Chip size="xs" tone={violations > 0 ? "destructive" : "success"}>
          {violations} {violations === 1 ? "violation" : "violations"}
        </Chip>
      </div>
    </div>
  )
}

export { GitForkIcon }
