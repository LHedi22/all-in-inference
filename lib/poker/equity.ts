import { jStat } from "jstat";
import type { Rng } from "../random";
import { assertDistinct, remainingDeck, type Card } from "./cards";
import { evaluate7 } from "./evaluate";

export interface EquityCounts {
  wins: number;
  ties: number;
  losses: number;
  total: number;
  /** P(win) + ½·P(tie). */
  equity: number;
}

function validate(hero: readonly Card[], board: readonly Card[], villain: readonly Card[] = []) {
  if (hero.length !== 2) throw new Error("Hero must hold exactly 2 cards");
  if (board.length !== 3 && board.length !== 4) {
    throw new Error("Only post-flop spots are supported: the board must have 3 or 4 cards");
  }
  if (villain.length !== 0 && villain.length !== 2) throw new Error("Villain must hold 2 cards");
  assertDistinct([...hero, ...board, ...villain]);
}

function finish(wins: number, ties: number, losses: number): EquityCounts {
  const total = wins + ties + losses;
  return { wins, ties, losses, total, equity: (wins + ties / 2) / total };
}

/** Calls `visit` with every completion of the board to 5 cards drawn from `deck`. */
function forEachRunout(deck: readonly Card[], need: number, visit: (runout: Card[]) => void) {
  if (need === 1) {
    for (let i = 0; i < deck.length; i++) visit([deck[i]]);
    return;
  }
  for (let i = 0; i < deck.length; i++) {
    for (let j = i + 1; j < deck.length; j++) visit([deck[i], deck[j]]);
  }
}

/** Exact equity against one known hand, enumerating every runout. */
export function exactEquityVsHand(
  hero: readonly Card[],
  villain: readonly Card[],
  board: readonly Card[],
): EquityCounts {
  validate(hero, board, villain);
  const deck = remainingDeck([...hero, ...villain, ...board]);
  let wins = 0;
  let ties = 0;
  let losses = 0;
  forEachRunout(deck, 5 - board.length, (runout) => {
    const full = [...board, ...runout];
    const h = evaluate7([...hero, ...full]);
    const v = evaluate7([...villain, ...full]);
    if (h > v) wins++;
    else if (h === v) ties++;
    else losses++;
  });
  return finish(wins, ties, losses);
}

/**
 * Exact equity heads-up against one opponent holding a uniformly random hand:
 * every runout × every opponent hand from the remaining cards (flop: 990 × 1081).
 */
export function exactEquity(hero: readonly Card[], board: readonly Card[]): EquityCounts {
  validate(hero, board);
  const deck = remainingDeck([...hero, ...board]);
  let wins = 0;
  let ties = 0;
  let losses = 0;
  const seven = new Array<Card>(7);
  forEachRunout(deck, 5 - board.length, (runout) => {
    const full = [...board, ...runout];
    const h = evaluate7([...hero, ...full]);
    for (let k = 0; k < 5; k++) seven[k + 2] = full[k];
    const rest = deck.filter((c) => !runout.includes(c));
    for (let i = 0; i < rest.length; i++) {
      seven[0] = rest[i];
      for (let j = i + 1; j < rest.length; j++) {
        seven[1] = rest[j];
        const v = evaluate7(seven);
        if (h > v) wins++;
        else if (h === v) ties++;
        else losses++;
      }
    }
  });
  return finish(wins, ties, losses);
}

/**
 * Standard error of an equity estimate: each deal scores 1 (win), ½ (tie) or 0 (loss); the estimate
 * is their mean, so se = s/√n with s the sample SD (n − 1) of those outcomes.
 */
export function equitySe(wins: number, ties: number, losses: number): number {
  const n = wins + ties + losses;
  const m = (wins + ties / 2) / n;
  const ss = wins * (1 - m) ** 2 + ties * (0.5 - m) ** 2 + losses * m ** 2;
  return Math.sqrt(ss / (n - 1) / n);
}

export interface MonteCarloEquity extends EquityCounts {
  /** Standard error of the equity estimate (sample SD of per-trial outcomes 0, ½, 1 over √n). */
  se: number;
  /** Two-sided confidence interval for the true equity, clamped to [0, 1]. */
  ci: [number, number];
  conf: number;
}

/**
 * Monte Carlo equity vs a random hand: each trial deals the opponent 2 cards and completes the board.
 * The estimate is a sample mean, so its CI is equity ± z*·se.
 */
export function monteCarloEquity(
  hero: readonly Card[],
  board: readonly Card[],
  trials: number,
  rng: Rng,
  conf = 0.95,
): MonteCarloEquity {
  validate(hero, board);
  if (!Number.isInteger(trials) || trials < 2) throw new Error("trials must be an integer ≥ 2");
  const deck = remainingDeck([...hero, ...board]);
  const need = 2 + (5 - board.length);
  const heroSeven = new Array<Card>(7);
  const villSeven = new Array<Card>(7);
  heroSeven[0] = hero[0];
  heroSeven[1] = hero[1];
  for (let k = 0; k < board.length; k++) heroSeven[k + 2] = villSeven[k + 2] = board[k];
  let wins = 0;
  let ties = 0;
  let losses = 0;
  for (let t = 0; t < trials; t++) {
    // partial Fisher–Yates: draw `need` distinct cards to the front of the deck
    for (let i = 0; i < need; i++) {
      const j = i + Math.floor(rng() * (deck.length - i));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    villSeven[0] = deck[0];
    villSeven[1] = deck[1];
    for (let k = board.length, d = 2; k < 5; k++, d++) heroSeven[k + 2] = villSeven[k + 2] = deck[d];
    const h = evaluate7(heroSeven);
    const v = evaluate7(villSeven);
    if (h > v) wins++;
    else if (h === v) ties++;
    else losses++;
  }
  const base = finish(wins, ties, losses);
  const m = base.equity;
  const se = equitySe(wins, ties, losses);
  const z = jStat.normal.inv(1 - (1 - conf) / 2, 0, 1);
  return { ...base, se, ci: [Math.max(0, m - z * se), Math.min(1, m + z * se)], conf };
}
