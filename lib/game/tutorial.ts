import type { Action } from "../poker/odds";

/**
 * Practice hand on the seat screen — never stored. Its odds are shown after the player acts, so
 * it is deliberately ≥ 10 pp away from every study spot (no anchoring). Exact equity vs a random
 * hand: 0.7285 (pinned by tests/game/public-spots.test.ts).
 */
export const TUTORIAL_SPOT: {
  hero: [string, string];
  board: string[];
  pot: number;
  toCall: number;
  trueEquity: number;
  correctAction: Action;
} = {
  hero: ["Tc", "Td"],
  board: ["As", "8h", "4d", "2c"],
  pot: 100,
  toCall: 50,
  trueEquity: 0.7285,
  correctAction: "call",
};
