import { mulberry32 } from "../random";
import type { BoardRow } from "./board";

/** Standard normal via Box–Muller. */
function normal(rng: () => number): number {
  const u = 1 - rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Seeded fake responses for rehearsing the dashboard without a backend (demo table only).
 * Mildly overconfident players: error ~ N(4, 10²) pp, 72% right on the key hand, ~8% flagged.
 */
export function fixtureRows(n: number, seed: number, start = Date.UTC(2026, 11, 1, 12)): BoardRow[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => ({
    id: `fixture-${seed}-${i}`,
    mean_error: Math.round(Math.min(100, Math.max(-100, 4 + 10 * normal(rng))) * 10) / 10,
    key_decision_correct: rng() < 0.72,
    flagged: rng() < 0.08,
    played_before: rng() < 0.4,
    device_type: rng() < 0.85 ? "touch" : "mouse",
    created_at: new Date(start + i * 7000).toISOString(),
  }));
}
