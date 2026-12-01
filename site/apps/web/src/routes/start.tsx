import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRightIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { MultiLangCode } from "@/components/code-block"

export const Route = createFileRoute("/start")({
  component: StartPage,
})

const QUICKSTART = {
  js: `import { init, Rng, Weighted, Markov, Model } from 'acausal';

await init();

using rng = new Rng(42);

// 1. Weighted choices with or without replacement
using loot = new Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 });
const drop = loot.draw(rng);
const hand = loot.drawMany(rng, 3, { replacement: false, exclude: ['legendary'] });

// 2. Markov sequence generation
using names = new Markov(2);
names.learn([['a', 'l', 'i', 'c', 'e'], ['a', 'l', 'i', 'n', 'a'], ['e', 'l', 'e', 'n', 'a']]);
const name = names.generate(rng, { min: 4, max: 8, maxAttempts: 20 }).join('');

// 3. Exact finite conditioning (root or non-root evidence)
using model = new Model({
  variables: [
    { id: 'weather', domain: ['clear', 'storm'] },
    { id: 'encounter', domain: ['patrol', 'smugglers', 'quiet'] },
  ],
  tables: [
    { target: 'weather', parents: [], rows: [{ given: {}, weights: { clear: 7, storm: 3 } }] },
    { target: 'encounter', parents: ['weather'], rows: [
      { given: { weather: 'clear' }, weights: { patrol: 5, smugglers: 2, quiet: 3 } },
      { given: { weather: 'storm' }, weights: { patrol: 0, smugglers: 4, quiet: 6 } },
    ]},
  ],
});
const posterior = model.posterior('weather', { encounter: 'smugglers' });
const sample = model.sample(rng, { encounter: 'smugglers' });
console.log({ drop, hand, name, posterior, sample });`,

  rust: `use std::collections::BTreeMap;
use acausal::{GenerateOptions, Markov, Model, ModelSpec, Replacement, Rng, Row, Table, Variable, Weighted};

fn main() -> Result<(), acausal::Error> {
    let mut rng = Rng::seeded(42);

    // 1. Weighted choices with or without replacement
    let loot = Weighted::new([("common", 60.0), ("uncommon", 25.0), ("rare", 12.0), ("legendary", 3.0)])?;
    let drop = loot.draw(&mut rng)?;
    let hand = loot.draw_many(&mut rng, 3, Replacement::Without, &["legendary"])?;

    // 2. Markov sequence generation
    let mut names = Markov::new(2)?;
    names.learn([vec!["a","l","i","c","e"], vec!["a","l","i","n","a"], vec!["e","l","e","n","a"]])?;
    let name = names.generate(&mut rng, GenerateOptions { min: 4, max: 8, max_attempts: 20, ..Default::default() })?;

    // 3. Exact finite conditioning
    let spec = ModelSpec {
        id: None,
        revision: None,
        variables: vec![
            Variable { id: "weather".into(), domain: vec!["clear".into(), "storm".into()] },
            Variable { id: "encounter".into(), domain: vec!["patrol".into(), "smugglers".into(), "quiet".into()] },
        ],
        tables: vec![
            Table { target: "weather".into(), parents: vec![], rows: vec![
                Row { parent_values: BTreeMap::new(), weights: BTreeMap::from([("clear".into(), 7.0), ("storm".into(), 3.0)]) },
            ]},
            Table { target: "encounter".into(), parents: vec!["weather".into()], rows: vec![
                Row { parent_values: BTreeMap::from([("weather".into(), "clear".into())]),
                      weights: BTreeMap::from([("patrol".into(), 5.0), ("smugglers".into(), 2.0), ("quiet".into(), 3.0)]) },
                Row { parent_values: BTreeMap::from([("weather".into(), "storm".into())]),
                      weights: BTreeMap::from([("patrol".into(), 0.0), ("smugglers".into(), 4.0), ("quiet".into(), 6.0)]) },
            ]},
        ],
        constraints: vec![],
    };
    let model = Model::compile(spec)?;
    let evidence = BTreeMap::from([("encounter".into(), "smugglers".into())]);
    let posterior = model.posterior("weather", &evidence, Default::default())?;
    println!("{drop:?} {hand:?} {name:?} {:?}", posterior.probabilities);
    Ok(())
}`,

  python: `from acausal import Markov, Model, Rng, Weighted

with Rng(42) as rng:
    with Weighted({"common": 60, "uncommon": 25, "rare": 12, "legendary": 3}) as loot:
        drop = loot.draw(rng)
        hand = loot.draw_many(rng, 3, replacement=False, exclude=["legendary"])

    with Markov(2) as names:
        names.learn([list("alice"), list("alina"), list("elena")])
        name = "".join(names.generate(rng, min=4, max=8, max_attempts=20))

    with Model({
        "variables": [
            {"id": "weather", "domain": ["clear", "storm"]},
            {"id": "encounter", "domain": ["patrol", "smugglers", "quiet"]},
        ],
        "tables": [
            {"target": "weather", "parents": [], "rows": [{"given": {}, "weights": {"clear": 7, "storm": 3}}]},
            {"target": "encounter", "parents": ["weather"], "rows": [
                {"given": {"weather": "clear"}, "weights": {"patrol": 5, "smugglers": 2, "quiet": 3}},
                {"given": {"weather": "storm"}, "weights": {"patrol": 0, "smugglers": 4, "quiet": 6}},
            ]},
        ],
    }) as model:
        posterior = model.posterior("weather", {"encounter": "smugglers"})
        sample = model.sample(rng, {"encounter": "smugglers"})
        print(drop, hand, name, posterior, sample)`,
}

const SNAPSHOT_CODE = {
  js: `const rng = new Rng(42);
const state = rng.snapshot();          // portable versioned Uint8Array
const fork = Rng.fromState(state);     // resumes identically anywhere`,
  rust: `let rng = Rng::seeded(42);
let bytes = rng.snapshot().encode();   // portable versioned RNG1 bytes
let fork = Rng::from_state(RngState::decode(&bytes)?)?;`,
  python: `rng = Rng(42)
state = rng.snapshot()                 # portable versioned bytes
fork = Rng.from_state(state)`,
}

function StartPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-14">
      <header className="space-y-3">
        <h1 className="text-2xl font-medium tracking-tight">Quick start</h1>
        <p className="text-sm text-muted-foreground">
          Models store reusable data and never hide an internal RNG. Pass a caller-owned{" "}
          <code className="font-mono text-foreground">Rng</code> into draws, or a stateless{" "}
          <code className="font-mono text-foreground">Counter</code> for order-independent
          parallel work.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Weighted, Markov, and Conditioning
        </h2>
        <MultiLangCode snippets={QUICKSTART} title="one core, three bindings" />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Portable state snapshots
        </h2>
        <p className="text-sm text-muted-foreground">
          <code className="font-mono text-foreground">Rng</code>,{" "}
          <code className="font-mono text-foreground">Markov</code>, and{" "}
          <code className="font-mono text-foreground">Model</code> all serialize to compact,
          versioned state snapshots you can store, fork, or transfer across runtimes.
        </p>
        <MultiLangCode snippets={SNAPSHOT_CODE} title="snapshot / restore" />
      </section>

      <div className="flex items-center justify-between border-t border-border pt-6">
        <Button variant="outline" size="sm" render={<Link to="/concepts" />}>
          Seven primitives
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
