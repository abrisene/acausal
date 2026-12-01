import { createFileRoute, Link } from "@tanstack/react-router"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { ArrowRightIcon, SparklesIcon } from "lucide-react"

import { LiveWorkbench } from "@/components/live-workbench"
import { MultiLangCode } from "@/components/code-block"

export const Route = createFileRoute("/")({
  component: Home,
})

const principles = [
  {
    title: "Models hold data, callers hold state",
    desc: "Pass an explicit `Rng` or stateless `Counter` into every draw. Clone streams, snapshot binary state, and fork worlds without hidden global mutation.",
  },
  {
    title: "Exact inference & bounded search",
    desc: "Conditioning computes exact posteriors with variable elimination; pairwise graph networks sample, solve, or repair under explicit work budgets — refusing with a reason instead of hanging.",
  },
  {
    title: "One dependency-free Rust core",
    desc: "Zero third-party crates. Compiled once to native and WebAssembly so Rust, JavaScript/TypeScript, and Python replay the exact same draws.",
  },
]

const installSnippets = {
  js: `npm install acausal@alpha    # Node 18+ or any browser (WASM included)`,
  rust: `cargo add acausal            # Rust 1.88+ (zero dependencies)`,
  python: `pip install --pre acausal    # Python 3.11+`,
}

function Home() {
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-12 px-6 py-16">
      <header className="space-y-4">
        <Badge variant="outline" className="font-mono">
          <SparklesIcon className="size-2.5" />
          seeded generation & inference
        </Badge>
        <h1 className="text-3xl font-medium tracking-tight">
          Deterministic randomness, conditioning, and graph sampling in one core
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          acausal combines seeded PRNG streams, 14 numeric distributions, weighted tables,
          Markov sequence models, exact finite conditioning, stateless counter hashing, and
          pairwise graph networks behind one zero-dependency Rust core — with identical
          WebAssembly and Python bindings.
        </p>
      </header>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Try it live
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            live · Rust compiled to wasm
          </span>
        </div>
        <Card>
          <CardContent className="p-4 sm:p-6">
            <LiveWorkbench />
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Design
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {principles.map((p) => (
            <Card key={p.title}>
              <CardHeader>
                <CardTitle className="text-sm">{p.title}</CardTitle>
                <CardDescription className="text-sm">{p.desc}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Install
        </h2>
        <MultiLangCode snippets={installSnippets} title="4.0.0-alpha.2" />
      </section>

      <section className="flex flex-wrap gap-2">
        <Button size="sm" render={<Link to="/start" />}>
          Quick start
          <ArrowRightIcon className="size-3" />
        </Button>
        <Button variant="outline" size="sm" render={<Link to="/playground" />}>
          Playground
          <ArrowRightIcon className="size-3" />
        </Button>
        <Button variant="outline" size="sm" render={<Link to="/concepts" />}>
          Concepts
          <ArrowRightIcon className="size-3" />
        </Button>
        <Button variant="outline" size="sm" render={<Link to="/guide" />}>
          Reference
          <ArrowRightIcon className="size-3" />
        </Button>
      </section>

      <footer className="flex items-center justify-between border-t border-border pt-6 text-xs text-muted-foreground">
        <span className="font-mono">acausal · nightwork</span>
        <Link
          to="/start"
          className="flex items-center gap-1.5 font-mono transition-colors hover:text-primary"
        >
          start
          <ArrowRightIcon className="size-3" />
        </Link>
      </footer>
    </div>
  )
}
