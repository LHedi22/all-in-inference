export type Action = "call" | "fold";

/** Break-even equity for a call: toCall / (pot + toCall). `pot` excludes the call. */
export function potOdds(pot: number, toCall: number): number {
  if (!Number.isFinite(pot) || pot < 0) throw new RangeError(`pot must be ≥ 0, got ${pot}`);
  if (!Number.isFinite(toCall) || toCall <= 0) {
    throw new RangeError(`toCall must be > 0, got ${toCall}`);
  }
  return toCall / (pot + toCall);
}

/** Calling is correct iff equity strictly exceeds the pot odds. */
export function correctAction(equity: number, pot: number, toCall: number): Action {
  if (!Number.isFinite(equity) || equity < 0 || equity > 1) {
    throw new RangeError(`equity must be in [0, 1], got ${equity}`);
  }
  return equity > potOdds(pot, toCall) ? "call" : "fold";
}
