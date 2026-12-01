# acausal docs site

The interactive documentation and playground site for [acausal](../README.md) —
hosted at [acausal.nightwork.dev](https://acausal.nightwork.dev) as a static
SPA (TanStack Start client/static build on Vercel).

The dependency-free Rust core runs directly in the browser via WebAssembly
(`acausal.wasm`), with no server runtime.

## Build the wasm first

```bash
python3 scripts/build-rust-bindings.py
```

## Run locally

```bash
cd site
pnpm install
cd apps/web
pnpm exec vite --host          # → http://localhost:5173/
```

## Test, typecheck, and build

```bash
cd site
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build        # → apps/web/dist/client
```

## Deploy (Vercel)

Configured in [`vercel.json`](vercel.json) with root directory `site/`:

- **Install:** `pnpm install --frozen-lockfile`
- **Build:** `pnpm --filter web build`
- **Output:** `apps/web/dist/client`
- **Domain:** `acausal.nightwork.dev`
