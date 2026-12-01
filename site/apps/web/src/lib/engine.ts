import * as acausal from "acausal"

export type AcausalEngine = typeof acausal

let ready: Promise<AcausalEngine> | null = null

/** Boot the WebAssembly engine once (works in Node/vitest and browser). */
export function ensureEngine(): Promise<AcausalEngine> {
  if (!ready) {
    ready = acausal
      .init()
      .then(() => acausal)
      .catch((err) => {
        ready = null
        throw err
      })
  }
  return ready
}
