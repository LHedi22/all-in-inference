import type { Card } from "./cards";

/** Hand categories, weakest to strongest. */
export const CATEGORY = {
  highCard: 0,
  pair: 1,
  twoPair: 2,
  trips: 3,
  straight: 4,
  flush: 5,
  fullHouse: 6,
  quads: 7,
  straightFlush: 8,
} as const;

/**
 * Packs a category and up to five tie-break ranks into one integer:
 * category << 20 | r1 << 16 | r2 << 12 | r3 << 8 | r4 << 4 | r5.
 * Larger is better; equal means a tie.
 */
function pack(category: number, ranks: number[]): number {
  let v = category;
  for (let i = 0; i < 5; i++) v = (v << 4) | (ranks[i] ?? 0);
  return v;
}

export function categoryOf(score: number): number {
  return score >> 20;
}

/** Highest straight in a 13-bit rank mask; returns its top rank, or −1. Handles the A-5 wheel. */
function straightHigh(mask: number): number {
  for (let top = 12; top >= 4; top--) {
    const run = 0b11111 << (top - 4);
    if ((mask & run) === run) return top;
  }
  // wheel: A,2,3,4,5 → ranks 12,0,1,2,3
  const wheel = (1 << 12) | 0b1111;
  return (mask & wheel) === wheel ? 3 : -1;
}

/** Top `k` ranks present in a mask, high to low. */
function topRanks(mask: number, k: number): number[] {
  const out: number[] = [];
  for (let r = 12; r >= 0 && out.length < k; r--) if (mask & (1 << r)) out.push(r);
  return out;
}

const counts = new Int8Array(13);
const suitCounts = new Int8Array(4);
const suitMasks = new Int32Array(4);

/** Score the best 5-card hand among 5–7 cards. Pure in effect; reuses scratch buffers for speed. */
export function evaluate7(cards: readonly Card[]): number {
  counts.fill(0);
  suitCounts.fill(0);
  suitMasks.fill(0);
  let rankMask = 0;
  for (const c of cards) {
    const r = c >> 2;
    const s = c & 3;
    counts[r]++;
    suitCounts[s]++;
    suitMasks[s] |= 1 << r;
    rankMask |= 1 << r;
  }

  let flushSuit = -1;
  for (let s = 0; s < 4; s++) if (suitCounts[s] >= 5) flushSuit = s;
  if (flushSuit >= 0) {
    const sf = straightHigh(suitMasks[flushSuit]);
    if (sf >= 0) return pack(CATEGORY.straightFlush, [sf]);
  }

  let quad = -1;
  const trips: number[] = [];
  const pairs: number[] = [];
  for (let r = 12; r >= 0; r--) {
    const n = counts[r];
    if (n === 4) quad = r;
    else if (n === 3) trips.push(r);
    else if (n === 2) pairs.push(r);
  }

  if (quad >= 0) {
    return pack(CATEGORY.quads, [quad, topRanks(rankMask & ~(1 << quad), 1)[0]]);
  }
  if (trips.length > 0 && (trips.length > 1 || pairs.length > 0)) {
    const pairRank = Math.max(trips[1] ?? -1, pairs[0] ?? -1);
    return pack(CATEGORY.fullHouse, [trips[0], pairRank]);
  }
  if (flushSuit >= 0) return pack(CATEGORY.flush, topRanks(suitMasks[flushSuit], 5));
  const st = straightHigh(rankMask);
  if (st >= 0) return pack(CATEGORY.straight, [st]);
  if (trips.length > 0) {
    return pack(CATEGORY.trips, [trips[0], ...topRanks(rankMask & ~(1 << trips[0]), 2)]);
  }
  if (pairs.length >= 2) {
    const [p1, p2] = pairs;
    return pack(CATEGORY.twoPair, [p1, p2, ...topRanks(rankMask & ~(1 << p1) & ~(1 << p2), 1)]);
  }
  if (pairs.length === 1) {
    return pack(CATEGORY.pair, [pairs[0], ...topRanks(rankMask & ~(1 << pairs[0]), 3)]);
  }
  return pack(CATEGORY.highCard, topRanks(rankMask, 5));
}
