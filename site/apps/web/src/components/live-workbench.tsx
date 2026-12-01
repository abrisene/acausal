import { useEffect, useMemo, useState } from "react"
import { DicesIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import { ensureEngine, type AcausalEngine } from "@/lib/engine"
import type { ModelDescription } from "acausal"

type DemoTab = "conditioning" | "weighted" | "markov"

export const ENCOUNTER_MODEL: ModelDescription = {
  variables: [
    { id: "weather", domain: ["clear", "fog", "storm"] },
    { id: "terrain", domain: ["road", "marsh", "ridge"] },
    { id: "encounter", domain: ["patrol", "smugglers", "beasts", "quiet"] },
  ],
  tables: [
    {
      target: "weather",
      parents: [],
      rows: [{ given: {}, weights: { clear: 5, fog: 3, storm: 2 } }],
    },
    {
      target: "terrain",
      parents: [],
      rows: [{ given: {}, weights: { road: 4, marsh: 3, ridge: 3 } }],
    },
    {
      target: "encounter",
      parents: ["weather", "terrain"],
      rows: [
        { given: { weather: "clear", terrain: "road" }, weights: { patrol: 6, smugglers: 2, beasts: 1, quiet: 3 } },
        { given: { weather: "clear", terrain: "marsh" }, weights: { patrol: 1, smugglers: 3, beasts: 5, quiet: 2 } },
        { given: { weather: "clear", terrain: "ridge" }, weights: { patrol: 3, smugglers: 2, beasts: 4, quiet: 3 } },
        { given: { weather: "fog", terrain: "road" }, weights: { patrol: 2, smugglers: 6, beasts: 2, quiet: 2 } },
        { given: { weather: "fog", terrain: "marsh" }, weights: { patrol: 0.5, smugglers: 5, beasts: 5, quiet: 1 } },
        { given: { weather: "fog", terrain: "ridge" }, weights: { patrol: 1, smugglers: 4, beasts: 4, quiet: 2 } },
        { given: { weather: "storm", terrain: "road" }, weights: { patrol: 1, smugglers: 3, beasts: 2, quiet: 6 } },
        { given: { weather: "storm", terrain: "marsh" }, weights: { patrol: 0.2, smugglers: 2, beasts: 6, quiet: 4 } },
        { given: { weather: "storm", terrain: "ridge" }, weights: { patrol: 0.5, smugglers: 1, beasts: 5, quiet: 6 } },
      ],
    },
  ],
  constraints: [{ forbid: { weather: "storm", encounter: "patrol" } }],
}

const DEFAULT_NAMES = [
  "alden", "aldric", "alen", "alina", "amara", "arden", "brennan", "corin",
  "darian", "elara", "elena", "emrys", "fiona", "garrick", "halden", "ilona",
  "kieran", "linnea", "lyra", "maren", "nolan", "orion", "rowan", "soren",
  "talia", "torin", "valen", "vesper", "wren", "yara",
]

export function LiveWorkbench() {
  const [engine, setEngine] = useState<AcausalEngine | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<DemoTab>("conditioning")
  const [seed, setSeed] = useState(42)

  // Conditioning state
  const [evidence, setEvidence] = useState<Record<string, string>>({ encounter: "smugglers" })

  // Weighted state
  const [weights, setWeights] = useState<Record<string, number>>({
    common: 60,
    uncommon: 25,
    rare: 12,
    legendary: 3,
  })

  // Markov state
  const [order, setOrder] = useState(2)

  useEffect(() => {
    ensureEngine()
      .then(setEngine)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const conditioningResult = useMemo(() => {
    if (!engine || tab !== "conditioning") return null
    const model = new engine.Model(ENCOUNTER_MODEL)
    const rng = new engine.Rng(seed)
    try {
      const posteriors = ENCOUNTER_MODEL.variables.map((v) => ({
        id: v.id,
        domain: v.domain,
        probs: model.posterior(v.id, evidence).probabilities,
      }))
      const samples = Array.from({ length: 4 }, () => model.sample(rng, evidence))
      return { posteriors, samples }
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) }
    } finally {
      rng.close()
      model.close()
    }
  }, [engine, tab, evidence, seed])

  const weightedResult = useMemo(() => {
    if (!engine || tab !== "weighted") return null
    const table = new engine.Weighted(weights)
    const rng = new engine.Rng(seed)
    try {
      const probs = table.probabilities()
      const draws = table.drawMany(rng, 200, { replacement: true })
      const counts: Record<string, number> = {}
      for (const k of Object.keys(weights)) counts[k] = 0
      for (const d of draws) counts[d] = (counts[d] ?? 0) + 1
      const hand = table.drawMany(rng, 3, { replacement: false })
      return { probs, counts, hand }
    } finally {
      rng.close()
      table.close()
    }
  }, [engine, tab, weights, seed])

  const markovResult = useMemo(() => {
    if (!engine || tab !== "markov") return null
    const chain = new engine.Markov(order)
    const rng = new engine.Rng(seed)
    try {
      chain.learn(DEFAULT_NAMES.map((n) => [...n]))
      const generated: string[] = []
      for (let i = 0; i < 8; i++) {
        generated.push(chain.generate(rng, { min: 4, max: 9, maxAttempts: 40 }).join(""))
      }
      const stats = chain.stats()
      return { generated, stats }
    } finally {
      rng.close()
      chain.close()
    }
  }, [engine, tab, order, seed])

  const toggleEvidence = (variable: string, value: string) => {
    setEvidence((prev) => {
      const next = { ...prev }
      if (next[variable] === value) delete next[variable]
      else next[variable] = value
      return next
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          {(
            [
              ["conditioning", "conditioning"],
              ["weighted", "weighted"],
              ["markov", "markov"],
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

      {error ? (
        <p className="font-mono text-xs text-destructive">{error}</p>
      ) : !engine ? (
        <p className="py-10 text-center font-mono text-xs text-muted-foreground">
          loading acausal.wasm…
        </p>
      ) : tab === "conditioning" && conditioningResult ? (
        "error" in conditioningResult ? (
          <p className="font-mono text-xs text-destructive">{conditioningResult.error}</p>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Click any value to pin evidence — including downstream{" "}
              <span className="font-mono text-foreground">encounter</span>. Exact variable
              elimination propagates backwards and forwards under the hard rule{" "}
              <span className="font-mono text-foreground">forbid(storm + patrol)</span>.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {conditioningResult.posteriors.map((v) => (
                <div key={v.id} className="space-y-2 rounded-md border border-border bg-background/60 p-3">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-medium text-foreground">{v.id}</span>
                    {evidence[v.id] ? (
                      <Badge variant="outline" className="font-mono text-[10px]">
                        pinned
                      </Badge>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    {v.domain.map((val) => {
                      const p = v.probs[val] ?? 0
                      const pinned = evidence[v.id] === val
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => toggleEvidence(v.id, val)}
                          className={cn(
                            "block w-full rounded border px-2 py-1 text-left font-mono text-xs transition-colors",
                            pinned
                              ? "border-primary bg-primary/15 text-foreground"
                              : "border-border/70 hover:border-border",
                          )}
                        >
                          <div className="flex justify-between">
                            <span>{val}</span>
                            <span className="text-muted-foreground">{(p * 100).toFixed(1)}%</span>
                          </div>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${Math.max(0, Math.min(100, p * 100))}%` }}
                            />
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
              <span>samples:</span>
              {conditioningResult.samples.map((s, i) => (
                <Badge key={i} variant="secondary" className="font-mono text-[11px]">
                  {s.weather} · {s.terrain} · {s.encounter}
                </Badge>
              ))}
            </div>
          </div>
        )
      ) : tab === "weighted" && weightedResult ? (
        <div className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {Object.entries(weights).map(([key, val]) => {
              const exact = (weightedResult.probs[key] ?? 0) * 100
              const emp = ((weightedResult.counts[key] ?? 0) / 200) * 100
              return (
                <div key={key} className="space-y-1 rounded-md border border-border bg-background/60 p-3">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-foreground">{key}</span>
                    <span className="text-muted-foreground">
                      w={val} · {exact.toFixed(1)}% exact ({emp.toFixed(0)}% in 200)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={val}
                    onChange={(e) =>
                      setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="w-full accent-[var(--color-primary)]"
                  />
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
            <span>3 without replacement:</span>
            {weightedResult.hand.map((item) => (
              <Badge key={item} variant="outline" className="font-mono text-xs">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      ) : tab === "markov" && markovResult ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 font-mono text-xs">
            <span className="text-muted-foreground">
              trained on {DEFAULT_NAMES.length} names · {String(markovResult.stats.gramCount)} grams ·{" "}
              avg out-degree {markovResult.stats.avgDegreeOut.toFixed(2)}
            </span>
            <div className="flex gap-1">
              {[1, 2, 3].map((n) => (
                <Button
                  key={n}
                  type="button"
                  size="sm"
                  variant={order === n ? "default" : "outline"}
                  onClick={() => setOrder(n)}
                  className="h-6 px-2 font-mono text-xs"
                >
                  order {n}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {markovResult.generated.map((name, i) => (
              <Badge key={`${name}-${i}`} variant="outline" className="px-2.5 py-1 font-mono text-sm">
                {name}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
        <span>0 Rust dependencies · deterministic across Rust, JS/WASM, Python</span>
        <span>acausal v4</span>
      </div>
    </div>
  )
}
