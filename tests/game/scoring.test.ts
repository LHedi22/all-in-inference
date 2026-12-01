import { describe, expect, it } from "vitest";
import handFile from "@/hands/v1.json";
import { handFileSchema } from "@/lib/poker/hand-file";
import { classifyProfile, qualityFlags, scoreAnswers, type AnswerInput } from "@/lib/game";

const file = handFileSchema.parse(handFile);
const truth = file.spots.map((s) => s.trueEquity * 100);
const key = file.spots.findIndex((s) => s.isKeySpot);

function answers(estimates: number[], opts: Partial<AnswerInput> = {}): AnswerInput[] {
  return estimates.map((estimate, handIndex) => ({
    handIndex,
    estimate,
    decision: file.spots[handIndex].correctAction,
    timeMs: 5000,
    ...opts,
  }));
}

describe("scoreAnswers", () => {
  it("error per hand = estimate − true equity (pp); mean over the 5 hands", () => {
    const est = [90, 50, 20, 60, 40];
    const r = scoreAnswers(file, answers(est));
    r.hands.forEach((h, i) => {
      expect(h.trueEquityPct).toBeCloseTo(truth[i], 10);
      expect(h.error).toBeCloseTo(est[i] - truth[i], 10);
    });
    const mean = est.reduce((a, e, i) => a + (e - truth[i]), 0) / 5;
    expect(r.meanError).toBeCloseTo(mean, 10);
    const mae = est.reduce((a, e, i) => a + Math.abs(e - truth[i]), 0) / 5;
    expect(r.meanAbsError).toBeCloseTo(mae, 10);
  });

  it("perfect estimates give mean error 0", () => {
    const r = scoreAnswers(file, answers(truth));
    expect(r.meanError).toBeCloseTo(0, 10);
  });

  it("key decision correct iff the key-spot decision matches correctAction", () => {
    const good = scoreAnswers(file, answers([50, 50, 50, 50, 51]));
    expect(good.keyDecisionCorrect).toBe(true);
    expect(good.decisionsCorrect).toBe(5);
    const wrong = answers([50, 50, 50, 50, 51]);
    wrong[key] = { ...wrong[key], decision: file.spots[key].correctAction === "call" ? "fold" : "call" };
    const bad = scoreAnswers(file, wrong);
    expect(bad.keyDecisionCorrect).toBe(false);
    expect(bad.decisionsCorrect).toBe(4);
  });

  it("sorts answers by hand index", () => {
    const shuffled = answers([10, 20, 30, 40, 50]).reverse();
    const r = scoreAnswers(file, shuffled);
    expect(r.hands.map((h) => h.estimate)).toEqual([10, 20, 30, 40, 50]);
  });

  it("rejects missing or duplicate hands", () => {
    const a = answers([1, 2, 3, 4, 5]);
    expect(() => scoreAnswers(file, a.slice(0, 4))).toThrow();
    expect(() => scoreAnswers(file, [...a.slice(0, 4), { ...a[0] }])).toThrow();
  });
});

describe("qualityFlags", () => {
  it("not flagged for normal answers", () => {
    expect(qualityFlags(answers([10, 20, 30, 40, 50]))).toEqual({ flagged: false, reasons: [] });
  });

  it("one rushed hand (< 1.5 s) is allowed, two are flagged", () => {
    const one = answers([10, 20, 30, 40, 50]);
    one[0] = { ...one[0], timeMs: 1499 };
    expect(qualityFlags(one).flagged).toBe(false);
    const two = [...one];
    two[1] = { ...two[1], timeMs: 400 };
    expect(qualityFlags(two)).toEqual({ flagged: true, reasons: ["rushed"] });
  });

  it("exactly 1.5 s is not rushed", () => {
    expect(qualityFlags(answers([10, 20, 30, 40, 50], { timeMs: 1500 })).flagged).toBe(false);
  });

  it("same estimate on all 5 hands is flagged", () => {
    expect(qualityFlags(answers([50, 50, 50, 50, 50]))).toEqual({
      flagged: true,
      reasons: ["same-estimate"],
    });
  });

  it("can report both reasons", () => {
    expect(qualityFlags(answers([50, 50, 50, 50, 50], { timeMs: 100 })).reasons).toEqual([
      "rushed",
      "same-estimate",
    ]);
  });
});

describe("classifyProfile", () => {
  it("calibrated when mean absolute error ≤ 10 pp", () => {
    expect(classifyProfile(8, 10).title).toBe("Calibrated Pro");
  });
  it("overconfident when mean error ≥ +5 pp", () => {
    expect(classifyProfile(12, 15).title).toBe("Overconfident Shark");
  });
  it("cautious when mean error ≤ −5 pp", () => {
    expect(classifyProfile(-12, 15).title).toBe("Cautious Rock");
  });
  it("big errors that cancel out", () => {
    expect(classifyProfile(1, 25).title).toBe("Lucky Gambler");
  });
  it("never uses money or prize language", () => {
    for (const [m, a] of [[8, 10], [12, 15], [-12, 15], [1, 25]] as const) {
      const p = classifyProfile(m, a);
      expect(`${p.title} ${p.blurb}`).not.toMatch(/\$|money|cash|prize|jackpot|wager|bet\b/i);
    }
  });
});
