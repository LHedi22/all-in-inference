import { describe, expect, it } from "vitest";
import {
  fullDeck,
  correctAction,
  exactEquity,
  exactEquityVsHand,
  monteCarloEquity,
  parseCards,
  potOdds,
} from "@/lib/poker";
import { mulberry32, shuffleInPlace } from "@/lib/random";

const c = (s: string) => parseCards(s.split(" "));

describe("exactEquityVsHand — known matchups", () => {
  it("dead hand: set vs overcards on the turn, no outs", () => {
    const r = exactEquityVsHand(c("Ah Kh"), c("Qc Qd"), c("Qh 7c 2s 3d"));
    expect(r.total).toBe(44);
    expect(r.equity).toBe(0);
  });

  it("15 outs on the turn: flush + open-ended straight draw vs aces", () => {
    // 9 hearts + 3 non-heart tens + 3 non-heart fives
    const r = exactEquityVsHand(c("9h 8h"), c("As Ac"), c("7h 6c 2h Kd"));
    expect(r.wins).toBe(15);
    expect(r.ties).toBe(0);
    expect(r.equity).toBeCloseTo(15 / 44, 12);
  });

  it("board straight both play: every river ties", () => {
    const r = exactEquityVsHand(c("Tc 2d"), c("Td 3c"), c("Ac Kd Qh Js"));
    expect(r.ties).toBe(r.total);
    expect(r.equity).toBe(0.5);
  });

  it("flop: counts all C(45,2) = 990 runouts", () => {
    const r = exactEquityVsHand(c("Ah Kh"), c("Qc Qd"), c("Qh 7c 2h"));
    expect(r.total).toBe(990);
    expect(r.wins + r.ties + r.losses).toBe(990);
  });

  it("symmetry over 200 random matchups: A vs B + B vs A = 1", () => {
    const rng = mulberry32(99);
    for (let k = 0; k < 200; k++) {
      const deck = shuffleInPlace(fullDeck(), rng);
      const a = deck.slice(0, 2);
      const b = deck.slice(2, 4);
      const board = deck.slice(4, 4 + (k % 2 ? 3 : 4));
      const ab = exactEquityVsHand(a, b, board);
      const ba = exactEquityVsHand(b, a, board);
      expect(ab.equity + ba.equity).toBeCloseTo(1, 12);
      expect(ab.wins).toBe(ba.losses);
      expect(ab.ties).toBe(ba.ties);
    }
  });

  it("symmetry: hero + villain = 1", () => {
    const board = c("Qh 7c 2h");
    const a = exactEquityVsHand(c("Ah Kh"), c("Qc Jd"), board);
    const b = exactEquityVsHand(c("Qc Jd"), c("Ah Kh"), board);
    expect(a.equity + b.equity).toBeCloseTo(1, 12);
    expect(a.wins).toBe(b.losses);
  });
});

describe("exactEquity vs a random hand", () => {
  it("made royal flush on the turn has equity exactly 1", () => {
    const r = exactEquity(c("As Ks"), c("Qs Js Ts 2d"));
    expect(r.total).toBe(Math.round((46 * 45) / 2) * 44);
    expect(r.equity).toBe(1);
  });

  it("flop enumeration covers 1081 × 990 outcomes", () => {
    const r = exactEquity(c("Ah Kh"), c("Qh 7c 2h"));
    expect(r.total).toBe(1081 * 990);
    expect(r.wins + r.ties + r.losses).toBe(r.total);
  });

  it("equals the average of equity vs every specific villain hand", () => {
    const hero = c("9h 8h");
    const board = c("7h 6c 2h Kd");
    const r = exactEquity(hero, board);
    // Recompute by brute force through exactEquityVsHand.
    const used = new Set([...hero, ...board]);
    const deck = Array.from({ length: 52 }, (_, i) => i).filter((x) => !used.has(x));
    let sum = 0;
    let count = 0;
    for (let i = 0; i < deck.length; i++) {
      for (let j = i + 1; j < deck.length; j++) {
        sum += exactEquityVsHand(hero, [deck[i], deck[j]], board).equity;
        count++;
      }
    }
    expect(r.equity).toBeCloseTo(sum / count, 12);
  });


  it("rejects preflop, river and overlapping cards", () => {
    expect(() => exactEquity(c("Ah Kh"), [])).toThrow();
    expect(() => exactEquity(c("Ah Kh"), c("2c 3c 4c 5c 6c"))).toThrow();
    expect(() => exactEquity(c("Ah Kh"), c("Ah 3c 4c"))).toThrow();
  });
});

describe("monteCarloEquity", () => {
  it("1M samples land within 0.2 pp of the exact flop equity, and the CI covers it", () => {
    const hero = c("Ah Kh");
    const board = c("Qh 7c 2h");
    const exact = exactEquity(hero, board).equity;
    const mc = monteCarloEquity(hero, board, 1_000_000, mulberry32(7));
    expect(Math.abs(mc.equity - exact)).toBeLessThan(0.002);
    expect(mc.ci[0]).toBeLessThanOrEqual(exact);
    expect(mc.ci[1]).toBeGreaterThanOrEqual(exact);
    expect(mc.se).toBeGreaterThan(0);
  }, 30_000);

  it("is reproducible with the same seed", () => {
    const hero = c("9h 8h");
    const board = c("7h 6c 2h");
    const a = monteCarloEquity(hero, board, 5000, mulberry32(1));
    const b = monteCarloEquity(hero, board, 5000, mulberry32(1));
    expect(a).toEqual(b);
  });

  it("CI is clamped to [0, 1]", () => {
    const mc = monteCarloEquity(c("As Ks"), c("Qs Js Ts"), 50, mulberry32(5));
    expect(mc.ci[1]).toBeLessThanOrEqual(1);
    expect(mc.ci[0]).toBeGreaterThanOrEqual(0);
  });

  it("CI narrows as samples grow", () => {
    const hero = c("9h 8h");
    const board = c("7h 6c 2h");
    const small = monteCarloEquity(hero, board, 1000, mulberry32(3));
    const big = monteCarloEquity(hero, board, 100_000, mulberry32(3));
    expect(big.ci[1] - big.ci[0]).toBeLessThan(small.ci[1] - small.ci[0]);
  });
});

describe("pot odds and correct action", () => {
  it("pot odds = toCall / (pot + toCall)", () => {
    expect(potOdds(100, 50)).toBeCloseTo(1 / 3, 12);
    expect(potOdds(150, 150)).toBe(0.5);
  });

  it("call iff equity > pot odds", () => {
    expect(correctAction(0.4, 100, 50)).toBe("call");
    expect(correctAction(0.3, 100, 50)).toBe("fold");
    expect(correctAction(0.5, 150, 150)).toBe("fold"); // equal is not >
  });

  it("validates inputs", () => {
    expect(() => potOdds(-1, 10)).toThrow();
    expect(() => potOdds(100, 0)).toThrow();
    expect(() => correctAction(1.2, 100, 50)).toThrow();
  });
});
