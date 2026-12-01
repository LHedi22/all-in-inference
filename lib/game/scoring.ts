import type { Action } from "../poker/odds";
import type { HandFile } from "../poker/hand-file";

export interface AnswerInput {
  handIndex: number;
  /** Win-chance guess, whole percent 0–100. */
  estimate: number;
  decision: Action;
  timeMs: number;
}

export interface ScoredHand {
  index: number;
  estimate: number;
  /** True equity in percent (0–100). */
  trueEquityPct: number;
  /** estimate − true equity, in percentage points. */
  error: number;
  decision: Action;
  correctAction: Action;
  isKeySpot: boolean;
}

export interface Score {
  hands: ScoredHand[];
  /** Mean of the 5 signed errors (pp) — the study's numerical variable. */
  meanError: number;
  meanAbsError: number;
  /** Decision on the key spot was correct — the study's categorical variable. */
  keyDecisionCorrect: boolean;
  decisionsCorrect: number;
}

/** Sorts and validates answers: exactly one per spot, indices 0…n−1. */
export function orderAnswers(file: HandFile, answers: readonly AnswerInput[]): AnswerInput[] {
  const sorted = [...answers].sort((a, b) => a.handIndex - b.handIndex);
  if (sorted.length !== file.spots.length || sorted.some((a, i) => a.handIndex !== i)) {
    throw new Error(`Expected exactly one answer for each of the ${file.spots.length} hands`);
  }
  return sorted;
}

/** Derived values, computed only on the server from the hand file. */
export function scoreAnswers(file: HandFile, answers: readonly AnswerInput[]): Score {
  const hands = orderAnswers(file, answers).map((a, i): ScoredHand => {
    const spot = file.spots[i];
    const trueEquityPct = spot.trueEquity * 100;
    return {
      index: i,
      estimate: a.estimate,
      trueEquityPct,
      error: a.estimate - trueEquityPct,
      decision: a.decision,
      correctAction: spot.correctAction,
      isKeySpot: spot.isKeySpot,
    };
  });
  const n = hands.length;
  const key = hands.find((h) => h.isKeySpot);
  if (!key) throw new Error("Hand file has no key spot");
  return {
    hands,
    meanError: hands.reduce((s, h) => s + h.error, 0) / n,
    meanAbsError: hands.reduce((s, h) => s + Math.abs(h.error), 0) / n,
    keyDecisionCorrect: key.decision === key.correctAction,
    decisionsCorrect: hands.filter((h) => h.decision === h.correctAction).length,
  };
}
