import { defineConfig } from "vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// Static SPA build for acausal.nightwork.dev (deployed on Vercel).
const config = defineConfig({
  base: "/",
  define: { "import.meta.env.VITE_SPA_SHELL": JSON.stringify("1") },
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
