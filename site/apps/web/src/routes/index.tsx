import { useState, type ReactNode } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRightIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/sigil-button"
import { ChipGroup, ChipGroupItem } from "@workspace/ui/components/chip"
import { CommandLine } from "@workspace/ui/components/command-line"
import {
  BayesianTriageExhibit,
  DistributionLabExhibit,
  InfiniteArchipelagoHero,
  NetworkRepairExhibit,
  SequenceAndLootExhibit,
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
      className="grid gap-6 border-t border-border py-14 lg:grid-cols-[minmax(0,4.2fr)_minmax(0,7.8fr)] lg:gap-12"
    >
      <div className="min-w-0 space-y-3">
        <p className="font-mono text-2xs font-semibold uppercase tracking-[0.12em] text-primary">{eyebrow}</p>
        <h2 className="text-2xl font-semibold tracking-tight text-balance">{title}</h2>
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
      {/* Dramatic full-width stage hero */}
      <section className="space-y-8 pt-10 pb-14 sm:pt-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
          <div className="min-w-0 space-y-4">
            <p className="font-mono text-2xs font-semibold uppercase tracking-[0.14em] text-primary">
              Zero-dependency Rust core · WASM · Python
            </p>
            <h1 className="text-[2.25rem] leading-[1.04] font-semibold tracking-tight text-balance sm:text-5xl">
              Deterministic worlds, exact Bayesian inference, and local graph repair.
            </h1>
            <p className="max-w-[58ch] text-base leading-relaxed text-pretty text-muted-foreground sm:text-[17px]">
              One zero-dependency Rust core for stateless coordinate hashing, 14 distributions, forkable PRNG streams,
              exact finite conditioning, blended Markov sequences, and pairwise graph solving — replaying byte-identical
              results across Rust, JavaScript/WASM, and Python.
            </p>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <ChipGroup
                aria-label="Language"
                size="xs"
                value={[lang]}
                onValueChange={(v) => v[0] && setLang(v[0] as Lang)}
              >
                <ChipGroupItem value="js">JS / WASM</ChipGroupItem>
                <ChipGroupItem value="rust">Rust</ChipGroupItem>
                <ChipGroupItem value="python">Python</ChipGroupItem>
              </ChipGroup>
              <span className="font-mono text-[11px] text-muted-foreground">v4.0.0-alpha.2</span>
            </div>
            <CommandLine command={INSTALL_CMD[lang]} />
            <div className="flex flex-wrap items-center gap-2.5">
              <Button size="default" className="px-5" nativeButton={false} render={<Link to="/start" />}>
                Quick start
              </Button>
              <Button
                size="default"
                variant="outline"
                className="px-5"
                nativeButton={false}
                render={<Link to="/playground" />}
              >
                Open full playground
              </Button>
            </div>
          </div>
        </div>

        {/* Full-width live infinite procedural archipelago (Counter) */}
        <InfiniteArchipelagoHero />
      </section>

      {/* Capability Offer bands */}
      <Offer
        id="conditioning"
        eyebrow="Exact Conditioning · Model"
        title="Pin symptoms or outcomes — propagate exact posteriors backwards"
        lead={
          <>
            Whether triaging a production incident ({code("alert=error_500")} with {code("db_load=ok")} immediately
            isolates {code("deploy=buggy")}) or directing game encounters under hard {code("forbid()")} rules,{" "}
            {code("Model")} runs exact variable elimination in microseconds — no Monte Carlo drift, no approximation.
          </>
        }
        action={
          <Link to="/playground" className="group/link">
            <Arrow>Build &amp; sample custom causal models in the playground</Arrow>
          </Link>
        }
      >
        <BayesianTriageExhibit />
      </Offer>

      <Offer
        id="networks"
        eyebrow="Graph Networks · networkRepair()"
        title="Edit a solved world directly, repair only the local blast radius"
        lead={
          <>
            Define neighbor compatibility tables, hard forbidden pairs ({code("0")} weight), and cardinality{" "}
            {code("counts")}. When a player or level designer paints over tiles and breaks rules, {code("networkRepair")}
            re-solves only the smallest local neighborhood needed to heal violations — and {code("networkSolve")}{" "}
            refuses cleanly with a typed reason if a search budget runs out.
          </>
        }
        action={
          <Link to="/guide" className="group/link">
            <Arrow>Read the NetworkSpec, solve &amp; repair reference</Arrow>
          </Link>
        }
      >
        <NetworkRepairExhibit />
      </Offer>

      <Offer
        id="distributions"
        eyebrow="14 Distributions & Forkable Streams"
        title="Model latency, drop rates, and priors — snapshot & fork with zero drift"
        lead={
          <>
            Models hold data; callers hold state. Sample from 14 continuous and discrete distributions, serialize an
            exact binary {code("snapshot()")} for savegames or reproducible simulations, and {code("clone()")} streams
            to branch parallel worlds byte-for-byte.
          </>
        }
        action={
          <Link to="/concepts" className="group/link">
            <Arrow>How explicit Rng state &amp; cross-language replay work</Arrow>
          </Link>
        }
      >
        <DistributionLabExhibit />
      </Offer>

      <Offer
        id="sequences"
        eyebrow="Markov & Dynamic Weighted Tables"
        title="Blend corpora smoothly or drive pity-timer loot tables live"
        lead={
          <>
            Interpolate multiple trained {code("Markov")} corpora with {code("Markov.blend")} and inspect exact
            perplexity via {code("score()")}, or mutate live drop odds with {code("Weighted.adjust()")} for bad-luck
            protection and sampling without replacement.
          </>
        }
        action={
          <Link to="/playground" className="group/link">
            <Arrow>Explore Weighted &amp; Markov tools in the playground</Arrow>
          </Link>
        }
      >
        <SequenceAndLootExhibit />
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
