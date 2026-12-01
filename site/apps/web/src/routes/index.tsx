import { useState, type ReactNode } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRightIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/sigil-button"
import { ChipGroup, ChipGroupItem } from "@workspace/ui/components/chip"
import { CommandLine } from "@workspace/ui/components/command-line"
import {
  CausalGraphExhibit,
  CounterFieldExhibit,
  DistributionLabExhibit,
  MarkovBlendExhibit,
  NetworkRepairExhibit,
} from "@/components/storefront-exhibits"

export const Route = createFileRoute("/")({
  component: HomePage,
})

type Lang = "js" | "rust" | "python"

const INSTALL_CMD: Record<Lang, string> = {
  js: "npm install acausal@alpha",
  rust: "cargo add acausal",
  python: "pip install --pre acausal",
}

const code = (text: string) => <code className="font-mono text-[0.9em] text-foreground">{text}</code>

function Arrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-medium underline-offset-4 group-hover/link:underline">
      {children}
      <ArrowRightIcon className="size-3.5" />
    </span>
  )
}

function Offer({
  id,
  eyebrow,
  title,
  lead,
  action,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  lead: ReactNode
  action: ReactNode
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className="grid gap-6 border-t border-border py-12 lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:gap-12"
    >
      <div className="min-w-0 space-y-3">
        <p className="font-mono text-2xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {eyebrow}
        </p>
        <h3 className="text-xl font-semibold tracking-tight text-balance">{title}</h3>
        <p className="max-w-[44ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">{lead}</p>
        <div className="pt-1">{action}</div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

function HomePage() {
  const [lang, setLang] = useState<Lang>("js")

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-8">
      {/* Split hero: promise + install + live causal factor graph */}
      <section className="grid gap-10 pt-10 pb-14 sm:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-12 lg:pt-16">
        <div className="min-w-0 space-y-6">
          <p className="font-mono text-2xs font-semibold uppercase tracking-[0.14em] text-primary">
            Zero-dependency Rust core · WASM · Python
          </p>
          <h1 className="text-[2.15rem] leading-[1.06] font-semibold tracking-tight text-balance sm:text-5xl">
            Deterministic randomness, exact inference, and graph sampling.
          </h1>
          <p className="max-w-[50ch] text-base leading-relaxed text-pretty text-muted-foreground sm:text-[17px]">
            One core for seeded PRNG streams, 14 numeric distributions, stateless coordinate hashing, weighted tables,
            blended Markov models, exact finite conditioning, and pairwise graph networks — replaying the exact same
            draws across Rust, JavaScript, and Python.
          </p>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <ChipGroup
                aria-label="Language"
                size="xs"
                value={[lang]}
                onValueChange={(v) => v[0] && setLang(v[0] as Lang)}
              >
                <ChipGroupItem value="js">JavaScript / WASM</ChipGroupItem>
                <ChipGroupItem value="rust">Rust</ChipGroupItem>
                <ChipGroupItem value="python">Python</ChipGroupItem>
              </ChipGroup>
              <span className="font-mono text-[11px] text-muted-foreground">v4.0.0-alpha.2</span>
            </div>
            <CommandLine command={INSTALL_CMD[lang]} className="max-w-xl" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" className="h-10 px-5 text-[14px]" nativeButton={false} render={<Link to="/start" />}>
              Quick start
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-10 px-5 text-[14px]"
              nativeButton={false}
              render={<Link to="/playground" />}
            >
              Open playground
            </Button>
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <CausalGraphExhibit />
          <p className="font-mono text-[11px] text-muted-foreground">
            Live {code("Model")} running in WebAssembly. Click any value — even downstream {code("encounter")} — to
            back-propagate exact posteriors.
          </p>
        </div>
      </section>

      {/* Capability Offer bands */}
      <Offer
        id="networks"
        eyebrow="Pairwise Graph Networks"
        title="Edit a solved world, repair only the blast radius"
        lead={
          <>
            Express neighbor compatibility tables, hard forbidden pairs ({code("0")} weight), and cardinality{" "}
            {code("counts")}. When a player or designer mutates a cell, {code("networkRepair")} re-solves only the
            smallest local neighborhood needed to heal violations — and {code("networkSolve")} refuses honestly with a
            typed reason when a budget runs out.
          </>
        }
        action={
          <Link to="/playground" className="group/link">
            <Arrow>Explore graph networks in the playground</Arrow>
          </Link>
        }
      >
        <NetworkRepairExhibit />
      </Offer>

      <Offer
        id="counter"
        eyebrow="Stateless Coordinate Hashing"
        title="O(1) deterministic fields without stepping an RNG"
        lead={
          <>
            {code("counterUnit(seed, [x, y, layer])")} hashes a seed and arbitrary integer keys directly into a
            uniform float or 32-bit word. Stream chunks in any order, teleport a thousand cells away, and come back to
            the exact same terrain and points of interest.
          </>
        }
        action={
          <Link to="/guide" className="group/link">
            <Arrow>Read the Counter &amp; Rng reference</Arrow>
          </Link>
        }
      >
        <CounterFieldExhibit />
      </Offer>

      <Offer
        id="distributions"
        eyebrow="Streams & 14 Distributions"
        title="Explicit RNG ownership, binary snapshots, and parallel forks"
        lead={
          <>
            Models hold data; callers hold state. Sample from 14 continuous and discrete distributions, capture an
            exact binary {code("snapshot()")} at any moment, and {code("clone()")} streams to branch timelines without
            drift.
          </>
        }
        action={
          <Link to="/concepts" className="group/link">
            <Arrow>How determinism &amp; state snapshots work</Arrow>
          </Link>
        }
      >
        <DistributionLabExhibit />
      </Offer>

      <Offer
        id="markov"
        eyebrow="Markov & Weighted Models"
        title="Blend corpora continuously and score every generated sequence"
        lead={
          <>
            Train variable-order {code("Markov")} models, blend multiple corpora with arithmetic, geometric, or
            harmonic weights, constrain outputs ({code("min")}, {code("max")}, {code("mustContain")}), and inspect
            exact log-probability and perplexity via {code("score()")}.
          </>
        }
        action={
          <Link to="/playground" className="group/link">
            <Arrow>Try Weighted &amp; Markov tools</Arrow>
          </Link>
        }
      >
        <MarkovBlendExhibit />
      </Offer>

      {/* Footer */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 font-mono text-xs text-muted-foreground">
        <span>acausal · zero-dependency Rust core · MIT</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/start" className="hover:text-foreground">
            start
          </Link>
          <Link to="/concepts" className="hover:text-foreground">
            concepts
          </Link>
          <Link to="/guide" className="hover:text-foreground">
            guide
          </Link>
          <Link to="/playground" className="hover:text-foreground">
            playground
          </Link>
          <a href="https://tessera.nightwork.dev" className="hover:text-foreground">
            tessera
          </a>
          <a href="https://pin-derive.nightwork.dev" className="hover:text-foreground">
            pin-derive
          </a>
        </div>
      </footer>
    </div>
  )
}
