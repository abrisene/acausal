import { useEffect, useState } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRightIcon, PlayIcon } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/sigil-button"
import { ChipGroup, ChipGroupItem } from "@workspace/ui/components/chip"
import { ensureEngine, type AcausalEngine } from "@/lib/engine"

export const Route = createFileRoute("/guide")({
  component: GuidePage,
})

type RecipeId = "rng" | "weighted" | "markov" | "model" | "network"

const RECIPES: Record<
  RecipeId,
  {
    label: string
    code: string
    run: (ac: AcausalEngine) => unknown
  }
> = {
  rng: {
    label: "Rng snapshot & fork",
    code: `const rng = new Rng(42)
const first = [rng.int(1, 100), rng.sample({ type: "beta", alpha: 2, beta: 5 })]
const bytes = rng.snapshot()
const fork  = Rng.fromState(bytes)
return { uses: Number(rng.uses()), snapBytes: bytes.length, nextA: rng.float(0, 1), nextB: fork.float(0, 1) }`,
    run: (ac) => {
      const rng = new ac.Rng(42)
      try {
        const first = [Number(rng.int(1, 100)), Number(rng.sample({ type: "beta", alpha: 2, beta: 5 }).toFixed(4))]
        const bytes = rng.snapshot()
        const fork = ac.Rng.fromState(bytes)
        try {
          return {
            first,
            uses: Number(rng.uses()),
            snapBytes: bytes.length,
            nextA: Number(rng.float(0, 1).toFixed(6)),
            nextB: Number(fork.float(0, 1).toFixed(6)),
          }
        } finally {
          fork.close()
        }
      } finally {
        rng.close()
      }
    },
  },
  weighted: {
    label: "Weighted drawMany",
    code: `const w = new Weighted({ iron: 50, silver: 30, gold: 15, relic: 5 })
w.adjust("relic", 15) // boost relic odds live
const rng = new Rng(7)
return { probs: w.probabilities(), hand: w.drawMany(rng, 3, { replacement: false }) }`,
    run: (ac) => {
      const w = new ac.Weighted({ iron: 50, silver: 30, gold: 15, relic: 5 })
      const rng = new ac.Rng(7)
      try {
        w.adjust("relic", 15)
        const probs = Object.fromEntries(
          Object.entries(w.probabilities()).map(([k, v]) => [k, Number(v.toFixed(3))]),
        )
        return { probs, hand: w.drawMany(rng, 3, { replacement: false }) }
      } finally {
        rng.close()
        w.close()
      }
    },
  },
  markov: {
    label: "Markov learn & score",
    code: `const m = new Markov(2).learn(["alden", "arden", "valen", "soren", "kieran"].map(s => [...s]))
const rng = new Rng(11)
const seq = m.generate(rng, { min: 4, max: 7 })
return { word: seq.join(""), score: m.score(seq) }`,
    run: (ac) => {
      const m = new ac.Markov(2).learn(
        ["alden", "arden", "valen", "soren", "kieran", "maren", "elara", "torin"].map((s) => [...s]),
      )
      const rng = new ac.Rng(11)
      try {
        const seq = m.generate(rng, { min: 4, max: 7 })
        const sc = m.score(seq)
        return {
          word: seq.join(""),
          isValid: sc.isValid,
          perplexity: Number(sc.perplexity.toFixed(2)),
          logProb: Number(sc.logProb.toFixed(2)),
        }
      } finally {
        rng.close()
        m.close()
      }
    },
  },
  model: {
    label: "Model exact posterior",
    code: `const model = new Model({
  variables: [{ id: "weather", domain: ["clear", "storm"] }, { id: "flight", domain: ["ok", "delayed"] }],
  tables: [
    { target: "weather", parents: [], rows: [{ given: {}, weights: { clear: 8, storm: 2 } }] },
    { target: "flight", parents: ["weather"], rows: [
      { given: { weather: "clear" }, weights: { ok: 9, delayed: 1 } },
      { given: { weather: "storm" }, weights: { ok: 1, delayed: 9 } },
    ] }
  ]
})
return model.posterior("weather", { flight: "delayed" })`,
    run: (ac) => {
      const model = new ac.Model({
        variables: [
          { id: "weather", domain: ["clear", "storm"] },
          { id: "flight", domain: ["ok", "delayed"] },
        ],
        tables: [
          { target: "weather", parents: [], rows: [{ given: {}, weights: { clear: 8, storm: 2 } }] },
          {
            target: "flight",
            parents: ["weather"],
            rows: [
              { given: { weather: "clear" }, weights: { ok: 9, delayed: 1 } },
              { given: { weather: "storm" }, weights: { ok: 1, delayed: 9 } },
            ],
          },
        ],
      })
      try {
        const p = model.posterior("weather", { flight: "delayed" })
        return {
          target: p.target,
          probabilities: Object.fromEntries(
            Object.entries(p.probabilities).map(([k, v]) => [k, Number(v.toFixed(4))]),
          ),
        }
      } finally {
        model.close()
      }
    },
  },
  network: {
    label: "Counter + networkSolve",
    code: `const hash = counterWord(42, [100, 200])
const sol = networkSolve({
  labels: 3,
  edges: [[[1, 0], [2, 0]], [[0, 0], [2, 0]], [[0, 0], [1, 0]]],
  tables: [[0, 10, 10, 10, 0, 10, 10, 10, 0]], // triangle 3-coloring
  unary: [[[0, 10], [1, 10], [2, 10]], [[0, 10], [1, 10], [2, 10]], [[0, 10], [1, 10], [2, 10]]],
}, 7)
return { hash: "0x" + (hash >>> 0).toString(16), sol }`,
    run: (ac) => {
      const hash = ac.counterWord(42, [100, 200])
      const sol = ac.networkSolve(
        {
          labels: 3,
          edges: [
            [[1, 0], [2, 0]],
            [[0, 0], [2, 0]],
            [[0, 0], [1, 0]],
          ],
          tables: [[0, 10, 10, 10, 0, 10, 10, 10, 0]],
          unary: [
            [[0, 10], [1, 10], [2, 10]],
            [[0, 10], [1, 10], [2, 10]],
            [[0, 10], [1, 10], [2, 10]],
          ],
        },
        7,
      )
      return { hash: "0x" + (hash >>> 0).toString(16).padStart(8, "0"), sol }
    },
  },
}

const API_GROUPS = [
  {
    title: "Rng",
    rows: [
      ["new Rng(seed) / Rng.fromLegacy(seed, uses) / Rng.fromState(bytes)", "Create or restore a deterministic MT19937 stream."],
      ["int(min, max) / float(min, max) / sample(distribution)", "Uniform integers, floats, or any of 14 numeric distributions."],
      ["uses() / snapshot() / clone()", "Inspect draw count, serialize portable bytes, or fork."],
    ],
  },
  {
    title: "Weighted",
    rows: [
      ["new Weighted(entries)", "Create from object, Map, or iterable of [value, weight] pairs."],
      ["set / adjust / remove / entries / probabilities", "Mutate raw weights and inspect normalized probabilities."],
      ["draw(rng, exclusions?) / drawMany(rng, n, { replacement, exclude })", "Draw with or without replacement; rejects impossible counts cleanly."],
    ],
  },
  {
    title: "Markov",
    rows: [
      ["new Markov(maxOrder)", "Create an arbitrary-order sequence model."],
      ["learn(sequences) / addTransition / addEndTransition", "Train from corpora or author explicit weighted transitions."],
      ["generate(rng, options) / step / score / stats / blend", "Generate bounded sequences, score validity, or blend models."],
    ],
  },
  {
    title: "Model (Conditioning)",
    rows: [
      ["new Model(spec, limits?)", "Compile variables, conditional tables, and allow/forbid constraints."],
      ["posterior(target, evidence?, limits?)", "Exact normalized distribution over target values under evidence."],
      ["sample(rng, evidence?, limits?)", "Sample full joint assignments consistent with root or non-root evidence."],
    ],
  },
  {
    title: "Counter, Network & PairStats",
    rows: [
      ["counterWord(seed, keys) / counterUnit(seed, keys)", "Stateless order-independent 32-bit hash word and top-24-bit unit integer (divide by 2²⁴ for [0, 1))."],
      ["networkSample / networkSolve / networkSolveRegion / networkRepair", "Gibbs+ICM sampling, AC-3 backtracking search, and local cluster repair."],
      ["networkViolations(spec, labels)", "Count rule violations on a candidate graph labelling."],
      ["new PairStats(labels) → observeGraph / observePair / table", "Learn per-relation lift or observed-only tables for Network."],
    ],
  },
]

function GuidePage() {
  const [engine, setEngine] = useState<AcausalEngine | null>(null)
  const [recipeId, setRecipeId] = useState<RecipeId>("model")
  const [output, setOutput] = useState<string | null>(null)

  useEffect(() => {
    ensureEngine().then((ac) => {
      setEngine(ac)
      setOutput(JSON.stringify(RECIPES.model.run(ac), null, 2))
    }).catch(() => {})
  }, [])

  function selectAndRun(id: RecipeId) {
    setRecipeId(id)
    if (!engine) return
    try {
      setOutput(JSON.stringify(RECIPES[id].run(engine), null, 2))
    } catch (e) {
      setOutput(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-14">
      <header className="max-w-3xl space-y-3">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Interactive API reference</h1>
          <Badge variant="outline" className="font-mono text-xs">
            v4.0.0-alpha.3
          </Badge>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          All three bindings expose the same operations over one binary ABI (v2). In JavaScript and Python, resource
          handles (<code className="font-mono text-foreground">Rng</code>,{" "}
          <code className="font-mono text-foreground">Weighted</code>,{" "}
          <code className="font-mono text-foreground">Markov</code>,{" "}
          <code className="font-mono text-foreground">Model</code>,{" "}
          <code className="font-mono text-foreground">PairStats</code>) support{" "}
          <code className="font-mono text-foreground">using</code> /{" "}
          <code className="font-mono text-foreground">with</code> deterministic cleanup.
        </p>
      </header>

      {/* Live interactive WASM runner */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
          <ChipGroup
            aria-label="Live API recipe"
            size="xs"
            value={[recipeId]}
            onValueChange={(v) => v[0] && selectAndRun(v[0] as RecipeId)}
          >
            {(Object.keys(RECIPES) as RecipeId[]).map((k) => (
              <ChipGroupItem key={k} value={k}>
                {RECIPES[k].label}
              </ChipGroupItem>
            ))}
          </ChipGroup>
          <Button size="xs" variant="default" onClick={() => selectAndRun(recipeId)}>
            <PlayIcon className="size-3" />
            run in WASM
          </Button>
        </div>
        <div className="grid divide-y divide-border lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
          <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-foreground/90">
            <code>{RECIPES[recipeId].code}</code>
          </pre>
          <div className="bg-background/70 p-4">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-primary">Live WASM return value</div>
            <pre className="overflow-x-auto font-mono text-[11.5px] leading-relaxed text-foreground">
              <code>{output ?? "Booting acausal.wasm…"}</code>
            </pre>
          </div>
        </div>
      </section>

      <div className="space-y-6">
        {API_GROUPS.map((group) => (
          <section key={group.title} className="space-y-2.5">
            <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {group.title}
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {group.rows.map(([sig, desc]) => (
                <div key={sig} className="grid gap-1 px-4 py-3 sm:grid-cols-[24rem_1fr] sm:gap-4">
                  <code className="font-mono text-xs text-primary">{sig}</code>
                  <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-6">
        <Button variant="outline" size="sm" nativeButton={false} render={<Link to="/start" />}>
          Quick start
          <ArrowRightIcon className="size-3" />
        </Button>
        <Button size="sm" nativeButton={false} render={<Link to="/playground" />}>
          Open workbench
          <ArrowRightIcon className="size-3" />
        </Button>
      </div>
    </div>
  )
}
