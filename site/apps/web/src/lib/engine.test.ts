import { describe, expect, it } from "vitest"
import { ensureEngine } from "./engine"
import { ENCOUNTER_MODEL } from "@/components/live-workbench"

describe("acausal wasm engine adapter", () => {
  it("runs Rng, Weighted, Markov, Model, Counter, and Network deterministically", async () => {
    const engine = await ensureEngine()

    const rng = new engine.Rng(42)
    const rolls = Array.from({ length: 4 }, () => rng.int(1, 6))
    expect(rolls).toEqual([3, 2, 4, 6])

    const loot = new engine.Weighted({ common: 60, uncommon: 25, rare: 12, legendary: 3 })
    const hand = loot.drawMany(rng, 3, { replacement: false, exclude: ["legendary"] })
    expect(hand).toHaveLength(3)
    expect(hand).not.toContain("legendary")

    const chain = new engine.Markov(2)
    chain.learn([
      ["a", "l", "i", "c", "e"],
      ["a", "l", "i", "n", "a"],
      ["e", "l", "e", "n", "a"],
    ])
    const generated = chain.generate(rng, { min: 4, max: 8, maxAttempts: 20 })
    expect(generated.length).toBeGreaterThanOrEqual(4)

    const model = new engine.Model(ENCOUNTER_MODEL)
    const stormPatrol = model.posterior("encounter", { weather: "storm" })
    expect(stormPatrol.probabilities.patrol ?? 0).toBe(0)
    const smugglerWeather = model.posterior("weather", { encounter: "smugglers" })
    expect(smugglerWeather.probabilities.fog).toBeGreaterThan(smugglerWeather.probabilities.storm)

    expect(engine.counterWord(1, [1])).toBe(engine.counterWord(1, [1]))

    const sol = engine.networkSolve(
      {
        labels: 2,
        edges: [[[1, 0]], [[0, 0], [2, 0]], [[1, 0]]],
        tables: [[0, 1, 1, 0]],
        unary: [[[0, 1], [1, 1]], [[0, 1], [1, 1]], [[0, 1], [1, 1]]],
      },
      7,
    )
    expect(sol.status).toBe("solved")
    if (sol.status === "solved") {
      expect(sol.labels[0]).not.toBe(sol.labels[1])
      expect(sol.labels[1]).not.toBe(sol.labels[2])
    }

    model.close()
    chain.close()
    loot.close()
    rng.close()
  })
})
