// Post-build step for the static SPA deploy (acausal.nightwork.dev).
import { copyFile, access } from "node:fs/promises"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const clientDir = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "client")
const shell = join(clientDir, "_shell.html")

await access(shell)

for (const name of ["index.html", "404.html"]) {
  await copyFile(shell, join(clientDir, name))
  console.log(`[finalize-spa] wrote dist/client/${name}`)
}
