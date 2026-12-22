# acausal

![license](https://img.shields.io/badge/license-Apache--2.0-blue) ![core](https://img.shields.io/badge/core-Rust%20%2B%20wasm-dea584) ![bindings](https://img.shields.io/badge/bindings-JS%20%C2%B7%20Rust%20%C2%B7%20Python-3178c6)

Seeded procedural generation, weighted choices, Markov sequence models, exact finite conditioning, stateless counter hashing, and pairwise graph networks — powered by one dependency-free Rust core across **Rust**, **JavaScript/TypeScript (WebAssembly)**, and **Python**.

## Primitives

- **`Rng`** — deterministic MT19937 stream with 14 numeric distributions (`uniform`, `normal`, `clamped_normal`, `log_normal`, `exponential`, `poisson`, `binomial`, `geometric`, `beta`, `gamma`, `weibull`, `cauchy`, `logistic`, `bernoulli`), portable binary state snapshots, and legacy seed/use-count import.
- **`Weighted`** — mutable raw-weight tables with derived probabilities, exclusions, and draws with or without replacement.
- **`Markov`** — arbitrary-order typed sequence models with separate start/end boundaries, scoring, statistics, and 5-strategy blending.
- **`Model`** — exact finite probabilistic conditioning via variable elimination with hard constraints (`allow` / `forbid`), root or non-root evidence, and explicit work limits.
- **`Counter`** — stateless keyed hash (`lowbias32`) whose output depends only on `(seed, keys)`, never call order.
- **`Network`** — pairwise graph networks with graph-coloured Gibbs + ICM sampling, arc-consistency backtracking search (`solve`, `solve_region`), cardinality `Count` rules, and local cluster `repair`.
- **`PairStats`** — learns per-relation pair tables and lift weights from labelled example graphs.

Models hold reusable data; callers supply random state explicitly.

## Install

```sh
cargo add acausal            # Rust 1.88+ (zero dependencies)
npm install acausal@alpha    # Node 18+ or any browser (WASM included)
pip install --pre acausal    # Python 3.11+
```

Version 4 is an alpha. The API can still change between alpha releases, so pin the exact version. On npm, `latest` is still 2.0.3; see [moving from 2.x or 3.x](bindings/javascript/README.md#moving-from-2x-or-3x).

## Quick start

### JavaScript / TypeScript

```js
import { init, Rng, Weighted, Markov } from 'acausal';

await init();

const rng = new Rng(42);
const loot = new Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 });
const drop = loot.draw(rng);
const hand = loot.drawMany(rng, 3, { replacement: false, exclude: ['legendary'] });

const names = new Markov(2);
names.learn([['a', 'l', 'i', 'c', 'e'], ['a', 'l', 'i', 'n', 'a'], ['e', 'l', 'e', 'n', 'a']]);
const generated = names.generate(rng, { min: 4, max: 8, maxAttempts: 20 }).join('');
```

Each object holds memory inside the WebAssembly module. Call `close()` when you are done with it, or declare it with `using` on Node 24 and later.

### Rust

```rust
use acausal::{GenerateOptions, Markov, Replacement, Rng, Weighted};

let mut rng = Rng::seeded(42);
let loot = Weighted::new([("common", 60.0), ("uncommon", 25.0), ("rare", 12.0), ("legendary", 3.0)])?;
let drop = loot.draw(&mut rng)?;
let hand = loot.draw_many(&mut rng, 3, Replacement::Without, &["legendary"])?;

let mut names = Markov::new(2)?;
names.learn([vec!["a", "l", "i", "c", "e"], vec!["a", "l", "i", "n", "a"]])?;
let generated = names.generate(&mut rng, GenerateOptions { min: 4, max: 8, max_attempts: 20, ..Default::default() })?;
```

### Python

```python
from acausal import Markov, Rng, Weighted

with Rng(42) as rng, Weighted({"common": 60, "uncommon": 25, "rare": 12, "legendary": 3}) as loot:
    drop = loot.draw(rng)
    hand = loot.draw_many(rng, 3, replacement=False, exclude=["legendary"])

with Rng(42) as rng, Markov(2) as names:
    names.learn([list("alice"), list("alina"), list("elena")])
    generated = "".join(names.generate(rng, min=4, max=8, max_attempts=20))
```

## Documentation

- [Moving from npm 2.x or 3.x](bindings/javascript/README.md#moving-from-2x-or-3x)
- [Rust API guide](rust/README.md)
- [JavaScript/TypeScript binding](bindings/javascript/README.md)
- [Python binding](bindings/python/README.md)
- [Pairwise network specification](docs/specs/network.md)
- [Binary ABI protocol](bindings/protocol.md)

## Development

```sh
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check
python3 scripts/build-rust-bindings.py
node scripts/smoke-bindings.mjs
PYTHONPATH=bindings/python python3 scripts/smoke-bindings.py
```

## License

Apache-2.0. See [LICENSE](LICENSE).
