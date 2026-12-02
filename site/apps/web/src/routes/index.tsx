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
              Procedural generation, story directors &amp; world simulation
            </p>
            <h1 className="text-[2.25rem] leading-[1.04] font-semibold tracking-tight text-balance sm:text-5xl">
              Living worlds that stay coherent when players poke them.
            </h1>
            <p className="max-w-[58ch] text-base leading-relaxed text-pretty text-muted-foreground sm:text-[17px]">
              Stream infinite worlds on demand, let narrative directors work backwards from the story beat you want,
              repair player edits on generated maps locally, blend fantasy languages, and tune game feel curves — all
              from one fast library in Rust, JS/WASM, and Python.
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

        {/* Full-width live infinite procedural archipelago */}
        <InfiniteArchipelagoHero />
      </section>

      {/* Capability Offer bands */}
      <Offer
        id="conditioning"
        eyebrow="Narrative Directors & AI Game Masters"
        title="Pin the story beat you want — reshape the world upstream to match"
        lead={
          <>
            Need the player to stumble onto <span className="text-foreground">smugglers</span> on the road, or want a
            murder-mystery engine that updates suspect odds as clues are found? Pin any outcome or hard rule (
            {code("forbid(storm + patrol)")}) and {code("Model")} propagates exact probabilities backwards and forwards
            instantly.
          </>
        }
        action={
          <Link to="/concepts" className="group/link">
            <Arrow>See interactive Bayesian &amp; graph diagrams</Arrow>
          </Link>
        }
      >
        <BayesianTriageExhibit />
      </Offer>

      <Offer
        id="networks"
        eyebrow="Self-Healing Procedural Maps"
        title="Let players sculpt a generated map — heal only the shoreline around the edit"
        lead={
          <>
            Encode worldbuilding adjacency rules (like keeping ocean away from alpine peaks) and region counts. When a
            player or designer paints over tiles, {code("networkRepair")} heals only the smallest local patch needed
            instead of regenerating the whole continent.
          </>
        }
        action={
          <Link to="/guide" className="group/link">
            <Arrow>Try live WASM recipes in the guide</Arrow>
          </Link>
        }
      >
        <NetworkRepairExhibit />
      </Offer>

      <Offer
        id="distributions"
        eyebrow="Game Feel & Organic Variety"
        title="Shape forest heights, loot rarity, and encounter tempo — not flat Math.random()"
        lead={
          <>
            Uniform randomness feels synthetic. Pick from 14 expressive curves — LogNormal for mostly-sapling forests
            with rare towering ancients, Beta for loot quality skew, Gamma for boss pacing, or Poisson for natural enemy
            waves.
          </>
        }
        action={
          <Link to="/playground" className="group/link">
            <Arrow>Explore all 14 distributions in the playground</Arrow>
          </Link>
        }
      >
        <DistributionLabExhibit />
      </Offer>

      <Offer
        id="sequences"
        eyebrow="World Lexicons & Dynamic Loot Tables"
        title="Blend regional naming styles smoothly or build pity-timer loot chests"
        lead={
          <>
            Interpolate trained {code("Markov")} naming corpora smoothly across border regions (Northern Fjord ↔
            Woodland Shire) with perplexity scoring, or adjust live drop weights with {code("Weighted.adjust()")} for
            bad-luck protection and deck-style draws.
          </>
        }
        action={
          <Link to="/playground" className="group/link">
            <Arrow>Try Weighted &amp; Markov tools</Arrow>
          </Link>
        }
      >
        <SequenceAndLootExhibit />
      </Offer>

      {/* Footer */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 font-mono text-xs text-muted-foreground">
        <span>acausal · Rust · JS/WASM · Python · MIT</span>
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
