import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRightIcon } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"

export const Route = createFileRoute("/guide")({
  component: GuidePage,
})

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
      ["draw(rng, { exclude }) / drawMany(rng, n, { replacement, exclude })", "Draw with or without replacement; rejects impossible counts cleanly."],
    ],
  },
  {
    title: "Markov",
    rows: [
      ["new Markov(maxOrder)", "Create an arbitrary-order sequence model."],
      ["learn(sequences) / addTransition / setEnd / setStart", "Train from corpora or author explicit weighted transitions."],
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
      ["counterWord(seed, keys) / counterUnit(seed, keys)", "Stateless order-independent 32-bit hash word and [0, 1) unit float."],
      ["networkSample / networkSolve / networkSolveRegion / networkRepair", "Gibbs+ICM sampling, AC-3 backtracking search, and local cluster repair."],
      ["networkViolations(spec, labels)", "Count rule violations on a candidate graph labelling."],
      ["new PairStats(labels) → observeGraph / observePair / table", "Learn per-relation lift or observed-only tables for Network."],
    ],
  },
]

function GuidePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-14">
      <header className="space-y-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-medium tracking-tight">API reference</h1>
          <Badge variant="outline" className="font-mono text-xs">
            v4.0.0-alpha.2
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          All three bindings expose the same operations over one binary ABI (v2). In JavaScript
          and Python, resource handles (<code className="font-mono text-foreground">Rng</code>,{" "}
          <code className="font-mono text-foreground">Weighted</code>,{" "}
          <code className="font-mono text-foreground">Markov</code>,{" "}
          <code className="font-mono text-foreground">Model</code>,{" "}
          <code className="font-mono text-foreground">PairStats</code>) support{" "}
          <code className="font-mono text-foreground">using</code> /{" "}
          <code className="font-mono text-foreground">with</code> deterministic cleanup.
        </p>
      </header>

      <div className="space-y-6">
        {API_GROUPS.map((group) => (
          <section key={group.title} className="space-y-2.5">
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              {group.title}
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {group.rows.map(([sig, desc]) => (
                <div key={sig} className="grid gap-1 px-4 py-3 sm:grid-cols-[20rem_1fr] sm:gap-4">
                  <code className="font-mono text-xs text-primary">{sig}</code>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-6">
        <Button variant="outline" size="sm" render={<Link to="/start" />}>
          Quick start
          <ArrowRightIcon className="size-3" />
        </Button>
        <Button size="sm" render={<Link to="/playground" />}>
          Open workbench
          <ArrowRightIcon className="size-3" />
        </Button>
      </div>
    </div>
  )
}
