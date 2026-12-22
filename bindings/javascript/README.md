# acausal

Seeded random numbers, weighted choices, Markov chains, exact conditional probability and graph networks for JavaScript and TypeScript. The engine is a Rust core compiled to WebAssembly. The package has no runtime dependencies.

> **Version 4 is an alpha and a new API.** It can change between alpha releases, so pin the exact version. `latest` on npm is still 2.0.3. See [Moving from 2.x or 3.x](#moving-from-2x-or-3x).

## Install

```sh
npm install --save-exact acausal@alpha
```

It is an ES module for Node 18 or later and for browsers.

## Quick start

```js
import { init, Rng, Weighted } from 'acausal';

await init();
const rng = new Rng(42);
const rewards = new Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 });
try {
  console.log(rewards.draw(rng));
  console.log(rewards.drawMany(rng, 3, { replacement: false, exclude: ['legendary'] }));
} finally {
  rewards.close();
  rng.close();
}
```

Call `init()` once before anything else. Node loads the bundled wasm file. In a browser, pass the wasm bytes or a URL if your bundler does not serve `acausal.wasm` beside the module. The file is exported as `acausal/acausal.wasm`.

`Rng` owns the random state. `Weighted`, `Markov` and `Model` take it as an argument when they draw, so one seed drives a whole program and cloning a model leaves the random state unchanged.

`rng.snapshot()` and `Rng.fromState(bytes)` resume the exact stream. Model snapshots hold model data separately.

Each object holds memory inside the WebAssembly module. Call `close()` when you are done with it, or declare it with `using` on Node 24 and later.

`rng.sample({ type: 'normal', mean: 170, stddev: 7 })` draws from a numeric distribution. `index.d.ts` declares all 14.

## Markov chains

```js
import { init, Rng, Markov } from 'acausal';

await init();
const rng = new Rng(42);
const names = new Markov(2);
try {
  names.learn([Array.from('alice'), Array.from('alina')]);
  console.log(names.generate(rng, { min: 4, max: 8, maxAttempts: 20 }));
} finally {
  names.close();
  rng.close();
}
```

`addTransition(context, next, weight)` adds a weighted edge by hand. `score` reports a sequence with an unsupported step as invalid.

## Conditional probability

```js
import { init, Rng, Model } from 'acausal';

await init();
const rng = new Rng(42);
const model = new Model({
  variables: [{ id: 'weather', domain: ['sun', 'rain'] }],
  tables: [{ target: 'weather', parents: [], rows: [
    { given: {}, weights: { sun: 3, rain: 1 } }
  ] }]
});
try {
  console.log(model.posterior('weather'));
  console.log(model.sample(rng, { weather: 'rain' }));
} finally {
  model.close();
  rng.close();
}
```

Answers are exact. When a question needs more work than its limits allow, the call throws an error instead of returning an estimate. Evidence can fix any variable, not only the first ones. Separate constraints must all hold; the alternatives inside one `allow` group are choices.

## Graph networks

`networkSolve`, `networkSample`, `networkRepair` and `PairStats` label the nodes of a graph so that neighbours fit together, which is the core of tile and level generation. Every draw is a hash of the seed and a key, so the result does not depend on call order.

## The same results in every language

The same seed and calls give the same integers, `float` values, booleans, weighted picks and network results in Rust, JavaScript and Python. A result that needs a logarithm, a power or a cosine can differ in its last digits, because each platform has its own math library. Examples are `normal` and `gamma` draws and posterior probabilities. Compare those with a small tolerance.

## Moving from 2.x or 3.x

Version 4 replaces the API. Code written for 2.x or 3.x does not run on it unchanged, and `acausal@2.0.3` stays on npm.

| 2.x and 3.x | 4 |
| --- | --- |
| `require('acausal')` | `import` only; the package is an ES module |
| Usable on import | `await init()` once first |
| `new Random({ seed })`, `RandomSampler` (3.x) | `new Rng(seed)` |
| `new Distribution({ seed, source })` | `new Weighted(source)`, and pass an `Rng` to each draw |
| `dist.pick(count, mask, exclusive)`; `dist.pick({ count, mask, exclusive })` in 3.x | `weighted.drawMany(rng, count, { exclude, replacement })` |
| `new MarkovChain({ seed, maxOrder })` | `new Markov(maxOrder)`, and pass an `Rng` to `generate` |
| `addSequence`, `addSequences`, `batch()` (3.x) | `learn(sequences)` |
| `addEdge(gram, last, next, order)` | `addTransition(context, next, weight)` |
| `next(gram)`, `last(gram)` | `step(context, rng, 'forward')`, `step(context, rng, 'backward')` |
| `mask` in `generate` | `mustNotContain`, which rejects a whole attempt instead of skipping a value |
| `constraints` (3.x) | `mustContain`, `mustNotContain`, `min`, `max`, `maxAttempts` |
| `interpolate`, `MarkovChain.blend` (3.x) | `Markov.blend([[a, 0.5], [b, 0.5]])` |
| `serialize()` and data objects | `snapshot()` and `fromState(bytes)` |
| Immutable classes, `freeze()` (3.x) | `clone()` before you change a model |

These have no replacement in 4: `analyze()`, `MultiDimMarkovChain`, custom delimiters, pattern and function constraints, and the number helpers that 3.x re-exported from `@acausal/scalr`.

Two things to plan for:

- **Saved data does not load.** Version 4 cannot read what `serialize()` wrote in 2.x or 3.x. Rebuild models from their source sequences and weights.
- **A seed keeps only some of its results.** Compared with 3.0.0-alpha.3, `new Rng(seed)` gives the same integers, floats and booleans. Compared with 2.0.3 it gives the same integers only. Integer ranges wider than 32 bits differ from both. To resume a saved stream, pass the old object's `seed` and `uses` to `Rng.fromLegacy(seed, uses)`. Weighted picks and Markov output are not guaranteed to match.

The 3.0 alpha split the code into `@acausal/random`, `@acausal/distributions`, `@acausal/markov`, `@acausal/sampler` and `@acausal/scalr`. Version 4 is one package again.

## License

Apache-2.0
