import { describe, expect, it } from "vitest";
import { HAND_FILES } from "@/lib/game";
import { CURVE_ALPHAS, LADDER_SIZE, P_BINS, simApi, type RunProgress } from "@/workers/sim-api";

describe("simApi (the lab worker's surface)", () => {
  it("coverage: summary + the first 100 intervals; ~50 progress updates ending at the total", () => {
    const seen: RunProgress[] = [];
    const r = simApi.coverage({ n: 10, conf: 0.95, reps: 1000, population: { kind: "normal", mu: 0, sigma: 10 } }, 244, (p) =>
      seen.push(p),
    );
    expect(r.ladder).toHaveLength(LADDER_SIZE);
    expect(r.hits).toBe(Math.round(r.rate * 1000));
    expect(seen).toHaveLength(50);
    expect(seen.at(-1)).toEqual({ done: 1000, total: 1000, count: r.hits });
    // same seed, same run
    expect(simApi.coverage({ n: 10, conf: 0.95, reps: 1000, population: { kind: "normal", mu: 0, sigma: 10 } }, 244)).toEqual(r);
  });

  it("coverage with fewer reps than the ladder keeps them all", () => {
    const r = simApi.coverage({ n: 5, conf: 0.9, reps: 7, population: { kind: "resample", values: [1, 2, 3] } }, 1);
    expect(r.ladder).toHaveLength(7);
    expect(r.trueMean).toBe(2);
  });

  it("falseAlarms: p-value bins sum to the runs, the curve agrees with the rate at α", () => {
    const r = simApi.falseAlarms({ n: 12, sigma: 10, mu0: 0, alpha: 0.05, reps: 2000 }, 244);
    expect(r.pBins).toHaveLength(P_BINS);
    expect(r.pBins.reduce((a, b) => a + b, 0)).toBe(2000);
    expect(r.curve.map((c) => c.alpha)).toEqual(CURVE_ALPHAS);
    expect(r.curve.find((c) => c.alpha === 0.05)?.rate).toBe(r.rate);
    // p ≤ 0.05 ⇔ first five bins, except a p of exactly 0.05 (probability 0)
    expect(r.pBins.slice(0, 5).reduce((a, b) => a + b, 0)).toBe(r.rejections);
  });

  it("houseOdds: parses the spot's cards and streams every checkpoint", () => {
    const s = HAND_FILES.v1.spots[2];
    const seen: number[] = [];
    const pts = simApi.houseOdds({ hero: s.hero, board: s.board, trials: 2000, conf: 0.95 }, 3, (p) => seen.push(p.trials));
    expect(seen).toEqual([10, 20, 50, 100, 200, 500, 1000, 2000]);
    expect(pts.map((p) => p.trials)).toEqual(seen);
    expect(Math.abs(pts.at(-1)!.equity - s.trueEquity)).toBeLessThan(4 * pts.at(-1)!.se);
  });

  it("CURVE_ALPHAS run 0.005 … 0.2 in 0.005 steps", () => {
    expect(CURVE_ALPHAS[0]).toBe(0.005);
    expect(CURVE_ALPHAS.at(-1)).toBe(0.2);
    expect(CURVE_ALPHAS).toContain(0.05);
    expect(CURVE_ALPHAS).toContain(0.01);
  });
});
