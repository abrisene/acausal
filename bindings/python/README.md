# acausal

Seeded random numbers, weighted choices, Markov chains, exact conditional probability and graph networks for Python. The engine is a Rust core that Python calls through `ctypes`. The package has no runtime dependencies.

> **Version 4 is an alpha.** The API can change between alpha releases, so pin the exact version.

## Install

```sh
pip install --pre acausal
```

It needs Python 3.11 or later. Each wheel holds a native library for one platform. On a platform without a wheel, build the library from source and set `ACAUSAL_LIBRARY` to its absolute path.

## Quick start

```python
from acausal import Rng, Weighted

with Rng(42) as rng, Weighted({"common": 60, "rare": 12}) as rewards:
    print(rewards.draw(rng))
    print(rewards.probabilities())
```

`Rng` owns the random state. `Weighted`, `Markov` and `Model` take it as an argument when they draw. Use `with` or `close()` to release native memory.

`rng.snapshot()` returns versioned bytes and `Rng.from_state(bytes)` resumes the exact stream. Models have their own snapshots, separate from the random state.

`rng.sample({"type": "normal", "mean": 170, "stddev": 7})` draws from one of 14 numeric distributions.

## Markov chains and conditional probability

```python
from acausal import Rng, Markov, Model

with Rng(42) as rng, Markov(2) as names:
    names.learn([list("alice"), list("alina")])
    print(names.generate(rng, min=4, max=8, max_attempts=20))

description = {
    "variables": [{"id": "weather", "domain": ["sun", "rain"]}],
    "tables": [{"target": "weather", "parents": [], "rows": [
        {"given": {}, "weights": {"sun": 3, "rain": 1}}
    ]}]
}
with Rng(42) as rng, Model(description) as model:
    print(model.posterior("weather"))
    print(model.sample(rng, {"weather": "rain"}))
```

Answers are exact. When a question needs more work than its limits allow, the call raises an error instead of returning an estimate. Evidence can fix any variable.

This package, the Rust crate `acausal` and the npm package `acausal` share one core. The same seed and calls give the same integers, `float` values, booleans, weighted picks and network results in Rust, JavaScript and Python. A result that needs a logarithm, a power or a cosine can differ in its last digits, because each platform has its own math library. Examples are `normal` and `gamma` draws and posterior probabilities. Compare those with a small tolerance.

## License

Apache-2.0
