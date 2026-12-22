# Change Log

One version covers the Rust crate, the npm package and the Python package. Python writes `4.0.0-alpha.3` as `4.0.0a3`.

## 4.0.0-alpha.3 (unreleased)

The first public release of version 4: a new Rust core with a WebAssembly binding for JavaScript and a native binding for Python. It replaces the TypeScript implementation of 1.x to 3.x. The npm README lists what changed for 2.x and 3.x code. Versions `4.0.0-alpha.1` and `4.0.0-alpha.2` were never published.

### Breaking changes for npm users of 2.x and 3.x

* The API is new: `Rng`, `Weighted`, `Markov` and `Model` replace `Random`, `RandomSampler`, `Distribution`, `MarkovChain` and their immutable, batch and multi-dimensional variants.
* The package is an ES module only, and `await init()` must run first.
* Data written by `serialize()` in 2.x or 3.x does not load.
* `analyze()`, `MultiDimMarkovChain` and the re-exported number helpers have no replacement.
* The five `@acausal/*` packages of the 3.0 alpha are part of `acausal` again.

### Added

* `Rng`: the MT19937 stream with 14 numeric distributions and exact snapshots. The same seed gives the same integers as 2.x, and the same integers, floats and booleans as 3.0.0-alpha.3.
* `Weighted`: raw weights with exclusions, and draws with or without replacement.
* `Markov`: sequence models of any order, with scoring, statistics and five ways to blend.
* `Model`: exact conditional probability over finite variables, with hard constraints and work limits.
* `Counter`, `Network` and `PairStats`: a hash that does not depend on call order, graph labelling by sampling, search and local repair, and neighbour statistics learned from examples.

### Fixed since the unpublished alpha.2

* A model compiled with its own limits uses them for `posterior` and `sample` when the call gives none.
* The logistic distribution no longer fails when the random draw falls on its upper end.
* `Weighted` refuses a weight that would make the total infinite.
* JavaScript: any iterable of pairs is accepted where a list was, partial `Limits` type-check, and `init` takes a URL.

<a name="3.0.0"></a>
# [3.0.0](https://github.com/abrisene/acausal/compare/v3.0.0...v2.0.1) (2025-11-08)

### Breaking Changes

* **Build Output**: Changed from `lib/` to `dist/` directory
* **Modular Structure**: Markov chain source split into `src/structures/markov/` with separate files for chain, batch, blend, multi-dim, types, utils, defaults
* **Removed `ScaledMarkovChain`**: Needs full rewrite; use `MultiDimMarkovChain` for structured states
* **Removed analysis/export methods**: `extractPatterns()`, `findSimilar()`, `exportAsGraph()`, `diff()`, `toJSON()`, `rankByLikelihood()`, `isAnomaly()`, `withSelector()` removed from `MarkovChain`
* **Removed `IMarkovChain` interface** and `StateId` type
* **`MarkovChainConstructor` is no longer generic** (was `MarkovChainConstructor<T>`)
* **`interpolate()` restricted to same type parameter** (was `<U extends string>` with unsafe cast)
* **`MultiDimMarkovChain` constructor changed**: `stateKey` now accepts `string | StateKeyFunction<T>`; string keys are looked up in a named-function registry
* **Node.js**: Minimum version now 18+ (was 14+)
* **TypeScript**: Upgraded to 5.6.3 with stricter type checking

### Features

* **Generic Types**: `MarkovChain<T extends string = string>`, `Distribution<T extends string = string>`
* **Batch Operations**: `MarkovChainBatch` class for efficient bulk `addSequence`/`addEdge`
* **Chain Blending**: `MarkovChain.blend()` and `interpolate()` with 5 strategies (arithmetic, geometric, harmonic, max, min)
* **Static Dual-API**: `MarkovChain.blendDTOs()`, `MarkovChain.score()`, `MarkovChain.getStats()` operate on DTOs without requiring instances
* **Sequence Scoring**: `score()` returns log probability, perplexity, and validity
* **Constraint-Based Generation**: `MCConstraints` with minLength, maxLength, mustContain, mustNotContain, pattern, validator, maxRetries
* **MultiDimMarkovChain**: Structured state spaces with named-function registry for serializable state keys
* **MultiDimMarkovChain Serialization**: `serialize()` / `fromDTO()` round-trip, `registerStateKey()` / `getStateKey()` for portable state key functions
* **Utility Methods**: `hasGram()`, `getGramsByOrder()`, `getStats()`

### Bug Fixes

* **Gram frequency**: `addEdge` now correctly increments gram frequency
* **`clone(0)`**: `Random.clone(0)` preserves zero use count
* **Constraint retry**: Failed constraint retries return last attempt, not empty array
* **Null safety**: Proper null checks throughout with `noUncheckedIndexedAccess`

### Internal

* Replaced `tsc` with `tsup` for ESM/CJS dual output
* Modern TypeScript 5.6.3 with strict mode
* Vitest with native ESM support
* 95% test coverage threshold enforced

<a name="2.0.1"></a>
## [2.0.1](https://github.com/abrisene/acausal/compare/v2.0.1...v2.0.0) (2021-09-08)
* Added "Analyze" function to Markov Chains.
* Fixed a minor bug which caused the passed "start" sequence to be mutated during Markov generation in some circumstances.
* Temporary changes to CI version to avoid [node 16.8 issues](https://github.com/nodejs/node/issues/40030).

<a name="2.0.0"></a>
# [2.0.0](https://github.com/abrisene/acausal/compare/v2.0.0...v1.0.7) (2021-09-05)


### Features

* Full conversion to Typescript.
* Rewrote Markov Chain class.
* Rewrote "Transition Matrix" class, now named "Distribution".
* Wrote "Random" class, backed by an internal MT19937 PRNG implementation.
* Rewrote Unit Tests.
* Test Coverage at > 99%
* Removed file loading utilities - these should be a separate module, or written ad hoc as needed with implementations.
* Wrote new readme and quickstart guides for Markov Chains and Distributions.
* Integration with Travis-CI and Coveralls.

<a name="1.0.7"></a>
## [1.0.7](https://github.com/abrisene/acausal/compare/v1.0.7...v1.0.1) (2021-04-16)


### Features

* Minor bugfixes.
* Updated npm developer dependencies.
* Added utilities for file loading.
* Added Unit Tests.
* Test Coverage at 83%.

<a name="1.0.1"></a>
# [1.0.0]() (2018-09-03)

### Features

* Initial Commit
* Markov Chain class allows creation of Markov Chains.
* Transition Matrix class allows creation of distributions used by Markov States.
* Utilities for managing async and creating deep copies.
