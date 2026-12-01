# acausal

Dependency-free Rust core (`rust/`) with WebAssembly (`bindings/javascript/`) and Python (`bindings/python/`) bindings. Interactive documentation and playground site lives in `site/` (`acausal.nightwork.dev`).

- Models own reusable data; callers supply random state explicitly (`Rng` or `Counter`).
- Keep the Rust core free of third-party dependencies.
- Gates: `cargo test`, `cargo clippy --all-targets -- -D warnings`, `cargo fmt --check`, `python3 scripts/build-rust-bindings.py`, `node scripts/smoke-bindings.mjs`, `PYTHONPATH=bindings/python python3 scripts/smoke-bindings.py`, and `site/` typecheck/test/build.
