import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"
import { DicesIcon } from "lucide-react"
import type { DistributionSpec, NetworkSpec } from "acausal"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import { ensureEngine, type AcausalEngine } from "@/lib/engine"
import { LiveWorkbench } from "@/components/live-workbench"

export const Route = createFileRoute("/playground")({
  component: PlaygroundPage,
})

type LabTab = "distributions" | "network" | "workbench"

const DIST_PRESETS: Record<string, { label: string; spec: DistributionSpec }> = {
  normal: { label: "Normal(170, 7)", spec: { type: "normal", mean: 170, stddev: 7 } },
  clampedNormal: {
    label: "ClampedNormal(170, 7, [160, 180])",
    spec: { type: "clampedNormal", mean: 170, stddev: 7, min: 160, max: 180 },
  },
  logNormal: { label: "LogNormal(1, 0.5)", spec: { type: "logNormal", mean: 1, stddev: 0.5 } },
  exponential: { label: "Exponential(2)", spec: { type: "exponential", rate: 2 } },
  poisson: { label: "Poisson(4)", spec: { type: "poisson", rate: 4 } },
  binomial: { label: "Binomial(16, 0.35)", spec: { type: "binomial", trials: 16, probability: 0.35 } },
  beta: { label: "Beta(2, 5)", spec: { type: "beta", alpha: 2, beta: 5 } },
  gamma: { label: "Gamma(3, 2)", spec: { type: "gamma", shape: 3, scale: 2 } },
  weibull: { label: "Weibull(2, 3)", spec: { type: "weibull", shape: 2, scale: 3, location: 0 } },
  logistic: { label: "Logistic(0, 1)", spec: { type: "logistic", location: 0, scale: 1 } },
}

const PALETTE = ["#5ba8c4", "#d4a853", "#53b88a", "#c4887a"]

/** Build a W x H 4-colouring grid NetworkSpec where adjacent cells cannot share a colour. */
function makeGridColouringSpec(w: number, h: number, labels: number): NetworkSpec {
  const n = w * h
  const edges: Array<Array<[number, number]>> = Array.from({ length: n }, () => [])
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (x + 1 < w) {
        edges[i].push([i + 1, 0])
        edges[i + 1].push([i, 0])
      }
      if (y + 1 < h) {
        edges[i].push([i + w, 0])
        edges[i + w].push([i, 0])
      }
    }
  }
  const table: number[] = []
  for (let a = 0; a < labels; a++) {
    for (let b = 0; b < labels; b++) {
      table.push(a === b ? 0 : 10)
    }
  }
  const unary = Array.from({ length: n }, () =>
    Array.from({ length: labels }, (_, l) => [l, 10] as [number, number]),
  )
  return { labels, edges, tables: [table], unary }
}

function PlaygroundPage() {
  const [engine, setEngine] = useState<AcausalEngine | null>(null)
  const [tab, setTab] = useState<LabTab>("distributions")
  const [seed, setSeed] = useState(42)

  // Distribution explorer
  const [distKey, setDistKey] = useState("normal")
  const [sampleCount, setSampleCount] = useState(1000)

  // Pairwise Network lab
  const [gridMode, setGridMode] = useState<"solve" | "sample" | "repair">("solve")
  const [colours, setColours] = useState(3)
  const gridW = 8
  const gridH = 5

  useEffect(() => {
    ensureEngine().then(setEngine).catch(() => {})
  }, [])

  const hist = useMemo(() => {
    if (!engine || tab !== "distributions") return null
    const rng = new engine.Rng(seed)
    try {
      const spec = DIST_PRESETS[distKey].spec
      const values = Array.from({ length: sampleCount }, () => rng.sample(spec))
      let min = Infinity
      let max = -Infinity
      let sum = 0
      for (const v of values) {
        if (v < min) min = v
        if (v > max) max = v
        sum += v
      }
      const mean = sum / values.length
      const bins = 24
      const span = max > min ? max - min : 1
      const counts = new Array<number>(bins).fill(0)
      for (const v of values) {
        const idx = Math.min(bins - 1, Math.floor(((v - min) / span) * bins))
        counts[idx] += 1
      }
      const peak = Math.max(1, ...counts)
      return { min, max, mean, counts, peak, uses: rng.uses() }
    } finally {
      rng.close()
    }
  }, [engine, tab, distKey, sampleCount, seed])

  const netResult = useMemo(() => {
    if (!engine || tab !== "network") return null
    const spec = makeGridColouringSpec(gridW, gridH, colours)
    const t0 = performance.now()
    if (gridMode === "sample") {
      const labels = engine.networkSample(spec, seed, { gibbs: 4, icm: 1 })
      const violations = engine.networkViolations(spec, labels)
      return {
        labels,
        status: violations === 0 ? "0 violations" : `${violations} violations`,
        detail: `Gibbs(4) + ICM(1) in ${(performance.now() - t0).toFixed(2)} ms`,
      }
    }
    if (gridMode === "repair") {
      const rough = engine.networkSample(spec, seed, { gibbs: 1, icm: 0 })
      const before = engine.networkViolations(spec, rough)
      const rep = engine.networkRepair(spec, rough, seed, {
        maxRadius: 4,
        maxDecisions: 50000,
        maxBacktracks: 500,
        maxRounds: 200,
      })
      return {
        labels: rep.labels,
        status: rep.status,
        detail: `started with ${before} conflicts → ${rep.rounds} repair rounds (${rep.changed} nodes changed) in ${(performance.now() - t0).toFixed(2)} ms`,
      }
    }
    const sol = engine.networkSolve(spec, seed, { maxDecisions: 50000, maxBacktracks: 500 })
    if (sol.status === "solved") {
      return {
        labels: sol.labels,
        status: "solved",
        detail: `${sol.decisions} decisions · ${sol.backtracks} backtracks in ${(performance.now() - t0).toFixed(2)} ms`,
      }
    }
    return {
      labels: new Array<number>(gridW * gridH).fill(0),
      status: `refused (${sol.reason})`,
      detail: `${sol.decisions} decisions · ${sol.backtracks} backtracks`,
    }
  }, [engine, tab, gridMode, colours, seed])

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Playground</h1>
          <p className="text-xs text-muted-foreground">
            Run distributions, pairwise graph networks, conditioning, weighted tables, and Markov
            chains live in WebAssembly.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {(
              [
                ["distributions", "distributions"],
                ["network", "graph network"],
                ["workbench", "conditioning · weighted · markov"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-mono text-xs transition-colors",
                  tab === id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSeed((s) => s + 1)}
            className="gap-1.5 font-mono text-xs"
          >
            <DicesIcon className="size-3" />
            seed {seed}
          </Button>
        </div>
      </div>

      {tab === "distributions" ? (
        <Card>
          <CardHeader className="space-y-3 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-mono text-sm">
                {DIST_PRESETS[distKey].label}
              </CardTitle>
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                {[250, 1000, 5000].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSampleCount(n)}
                    className={cn(
                      "rounded px-2 py-0.5 transition-colors",
                      sampleCount === n ? "bg-muted text-foreground" : "hover:text-foreground",
                    )}
                  >
                    n={n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(DIST_PRESETS).map(([k]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDistKey(k)}
                  className={cn(
                    "rounded px-2 py-0.5 font-mono text-xs transition-colors",
                    distKey === k
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {k}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {hist ? (
              <>
                <div className="flex h-52 items-end gap-1 rounded-md border border-border bg-background/60 p-4">
                  {hist.counts.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex-1 rounded-t-xs bg-primary/80 transition-all hover:bg-primary"
                      style={{ height: `${Math.max(2, (c / hist.peak) * 100)}%` }}
                      title={`${c} samples`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-4 font-mono text-xs text-muted-foreground">
                  <span>min {hist.min.toFixed(3)}</span>
                  <span>mean {hist.mean.toFixed(3)}</span>
                  <span>max {hist.max.toFixed(3)}</span>
                  <span>rng uses {hist.uses}</span>
                </div>
              </>
            ) : (
              <p className="py-12 text-center font-mono text-xs text-muted-foreground">
                loading acausal.wasm…
              </p>
            )}
          </CardContent>
        </Card>
      ) : tab === "network" ? (
        <Card>
          <CardHeader className="space-y-3 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-mono text-sm">
                Pairwise graph network ({gridW}×{gridH} grid, adjacent cells must differ)
              </CardTitle>
              <div className="flex items-center gap-2">
                {(["solve", "sample", "repair"] as const).map((m) => (
                  <Button
                    key={m}
                    type="button"
                    size="sm"
                    variant={gridMode === m ? "default" : "outline"}
                    onClick={() => setGridMode(m)}
                    className="h-7 font-mono text-xs"
                  >
                    {m}
                  </Button>
                ))}
                <div className="flex gap-1 border-l border-border pl-2">
                  {[2, 3, 4].map((c) => (
                    <Button
                      key={c}
                      type="button"
                      size="sm"
                      variant={colours === c ? "secondary" : "ghost"}
                      onClick={() => setColours(c)}
                      className="h-7 px-2 font-mono text-xs"
                    >
                      {c}c
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {netResult ? (
              <>
                <div
                  className="mx-auto grid max-w-lg gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${gridW}, 1fr)` }}
                >
                  {netResult.labels.map((label, idx) => (
                    <div
                      key={idx}
                      className="flex aspect-square items-center justify-center rounded border border-border/40 font-mono text-xs font-medium text-background"
                      style={{ background: PALETTE[label % PALETTE.length] }}
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <Badge variant="outline">{netResult.status}</Badge>
                  <span className="text-muted-foreground">{netResult.detail}</span>
                </div>
              </>
            ) : (
              <p className="py-12 text-center font-mono text-xs text-muted-foreground">
                loading acausal.wasm…
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 sm:p-6">
            <LiveWorkbench />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
