import { defineConfig } from "vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// Static SPA build for acausal.nightwork.dev (deployed on Vercel).
// The engine is the dependency-free Rust core compiled to WebAssembly (`acausal.wasm`).
const config = defineConfig({
  base: "/",
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tailwindcss(),
    tanstackStart({ spa: { enabled: true } }),
    viteReact(),
  ],
  server: {
    fs: {
      allow: ["../../..", "."],
    },
  },
})

export default config
