import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRightIcon } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/sigil-button"
import {
  ArchitectureDiagram,
  ExplainingAwayDiagram,
  GraphModesDiagram,
  StreamVsCounterDiagram,
} from "@/components/concept-diagrams"

export const Route = createFileRoute("/concepts")({
  component: ConceptsPage,
})

const PRIMITIVES = [
  {
    name: "Rng & Distribution",
    summary:
      "MT19937 stream with 14 continuous and discrete distributions (uniform, normal, clamped normal, log-normal, exponential, Poisson, binomial, geometric, beta, gamma, Weibull, Cauchy, logistic, Bernoulli). Full binary state snapshots (`RNG1`) and legacy seed/use-count import.",
  },
  {
    name: "Weighted",
    summary:
      "Mutable raw-weight table. Weights stay unnormalized; probabilities are derived on demand. Supports per-call exclusions and draws with or without replacement; impossible counts error before touching the RNG.",
  },
  {
    name: "Markov",
    summary:
      "Arbitrary-order sequence model over typed contexts with separate start and end boundary weights (no string delimiter collisions). Supports `score`, `stats`, explicit length bounds, exhaustion errors, and 5-strategy `blend`.",
  },
  {
    name: "Model (Finite Conditioning)",
    summary:
      "Exact variable elimination (min-fill ordering) over discrete conditional tables and hard constraints (`allow` / `forbid`). Conditions on root or downstream evidence with explicit work budgets (`Limits`).",
  },
  {
    name: "Counter",
    summary:
      "Stateless keyed hash (`lowbias32`). `counterWord(seed, keys)` and `counterUnit(seed, keys)` depend only on the seed and keys, never on call order — ideal for parallel or spatial generation.",
  },
  {
    name: "Network",
    summary:
      "Pairwise graph network with per-node unary weights, per-edge pair tables (0 forbids), and cardinality `Count` rules. Offers graph-coloured Gibbs + ICM `sample`, arc-consistency backtracking `solve` & `solveRegion`, and local cluster `repair`.",
  },
  {
    name: "PairStats",
    summary:
      "Learns per-relation neighbour lift tables and observed-pair support tables from labelled example graphs for feeding directly into `Network`.",
  },
]

function ConceptsPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-12 px-6 py-14">
      <header className="max-w-3xl space-y-3">
        <p className="font-mono text-2xs font-semibold uppercase tracking-[0.14em] text-primary">Architecture &amp; mental model</p>
        <h1 className="text-3xl font-semibold tracking-tight">Seven primitives, one deterministic core</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Every primitive in acausal obeys three invariants: reusable models never own hidden random state, invalid
          parameters or exhausted budgets return explicit errors rather than silent fallbacks, and Rust, JS/WASM, and
          Python run the exact same engine.
        </p>
      </header>

      {/* Architecture diagram */}
      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">1. Core &amp; language targets</h2>
        <ArchitectureDiagram />
      </section>

      {/* Interactive Rng vs Counter diagram */}
      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          2. Stateful streams vs. stateless coordinate hashing
        </h2>
        <StreamVsCounterDiagram />
      </section>

      {/* Interactive Explaining Away DAG */}
      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          3. Exact variable elimination (Conditioning)
        </h2>
        <ExplainingAwayDiagram />
      </section>

      {/* Interactive Pairwise Graph */}
      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          4. Pairwise graph solving &amp; local cluster repair
        </h2>
        <GraphModesDiagram />
      </section>

      {/* Complete primitive map */}
      <section className="space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">5. All seven primitives</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {PRIMITIVES.map((p) => (
            <Card key={p.name}>
              <CardHeader className="py-3.5">
                <CardTitle className="font-mono text-sm text-primary">{p.name}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">{p.summary}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-2 rounded-xl border border-border bg-card p-5">
        <h2 className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Built on acausal</h2>
        <p className="text-sm text-muted-foreground">
          <a
            href="https://tessera.nightwork.dev"
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:text-primary"
          >
            Tessera
          </a>{" "}
          builds tile layouts on square, hex, Voronoi, blended, and coursed masonry lattices directly on top of
          acausal&apos;s <code className="font-mono text-foreground">Counter</code>,{" "}
          <code className="font-mono text-foreground">Network</code>, and{" "}
          <code className="font-mono text-foreground">PairStats</code>.
        </p>
      </section>

      <div className="flex items-center justify-between border-t border-border pt-6">
        <Button variant="outline" size="sm" nativeButton={false} render={<Link to="/guide" />}>
          Interactive API reference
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
