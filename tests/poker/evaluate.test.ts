import { describe, expect, it } from "vitest";
import { Hand } from "pokersolver";
import { CATEGORY, cardToString, categoryOf, evaluate7, fullDeck, parseCards } from "@/lib/poker";
import { mulberry32, shuffleInPlace } from "@/lib/random";

const ev = (s: string) => evaluate7(parseCards(s.split(" ")));

describe("evaluate7 categories", () => {
  const cases: [string, number][] = [
    ["As Ks Qs Js Ts 2d 3c", CATEGORY.straightFlush],
    ["5d 4d 3d 2d Ad Kc Qh", CATEGORY.straightFlush], // steel wheel
    ["9c 9d 9h 9s 2c 3d 4h", CATEGORY.quads],
    ["Kc Kd Kh 2s 2c 3d 4h", CATEGORY.fullHouse],
    ["Kc Kd Kh 2s 2c 2d 4h", CATEGORY.fullHouse], // two trips
    ["Ah 9h 7h 4h 2h Kc Kd", CATEGORY.flush],
    ["Ah 2c 3d 4s 5h Kc Kd", CATEGORY.straight], // wheel
    ["Th Jc Qd Ks Ah 2c 2d", CATEGORY.straight],
    ["7c 7d 7h As Kd 2c 4h", CATEGORY.trips],
    ["7c 7d 5h 5s Kd Kc 4h", CATEGORY.twoPair], // three pairs
    ["7c 7d 5h 9s Kd 2c 4h", CATEGORY.pair],
    ["Ac Jd 9h 7s 5d 3c 2h", CATEGORY.highCard],
  ];
  for (const [hand, cat] of cases) {
    it(hand, () => expect(categoryOf(ev(hand))).toBe(cat));
  }

  it("orders hands correctly within a category", () => {
    expect(ev("Ah 2c 3d 4s 5h Kc Qd")).toBeLessThan(ev("2c 3d 4s 5h 6h Kc Qd")); // wheel < 6-high
    expect(ev("Ac Ad Kh Qs Jd 2c 3h")).toBeGreaterThan(ev("Ac Ad Kh Qs Td 2c 3h")); // kicker
    expect(ev("Kc Kd Kh 2s 2c 3d 4h")).toBeLessThan(ev("Kc Kd Kh 3s 3c 2d 4h"));
    expect(ev("As Ks Qs Js 9s 2d 3c")).toBeGreaterThan(ev("Ks Qs Js 9s 8s 2d 3c"));
    // board flush: a higher card of the suit in hand plays
    expect(ev("Ah 2c 9h 7h 5h 3h 2h")).toBeGreaterThan(ev("Qc 4d 9h 7h 5h 3h 2h"));
    // board flush both play: tie
    expect(ev("2c 3d Ah Kh 9h 7h 5h")).toBe(ev("4c 6d Ah Kh 9h 7h 5h"));
    // three pairs: the third pair's rank is the kicker (KK 77 + 5 beats KK 77 + 4)
    expect(ev("Kc Kd 7h 7s 5d 5c 4h")).toBeGreaterThan(ev("Kc Kd 7h 7s 4d 3c 2h"));
    // 6th/7th cards don't play
    expect(ev("Ac Kd Qh Js 9d 3c 2h")).toBe(ev("Ac Kd Qh Js 9d 4c 2h"));
  });
});

describe("evaluate7 agrees with pokersolver", () => {
  it("on 3000 random head-to-head comparisons", () => {
    const rng = mulberry32(2026);
    const deck = fullDeck();
    for (let i = 0; i < 3000; i++) {
      shuffleInPlace(deck, rng);
      const board = deck.slice(0, 5);
      const a = [deck[5], deck[6], ...board];
      const b = [deck[7], deck[8], ...board];
      const mine = Math.sign(evaluate7(a) - evaluate7(b));
      const ha = Hand.solve(a.map(cardToString));
      const hb = Hand.solve(b.map(cardToString));
      const winners = Hand.winners([ha, hb]);
      const theirs = winners.length === 2 ? 0 : winners[0] === ha ? 1 : -1;
      expect(mine, `${a.map(cardToString)} vs ${b.map(cardToString)}`).toBe(theirs);
    }
  });
});
