import { describe, expect, it } from "vitest";
import { shareText, signedPP } from "@/app/play/[code]/result-format";

describe("signedPP", () => {
  it("shows an explicit sign, 1 decimal, real minus", () => {
    expect(signedPP(12.34)).toBe("+12.3 pp");
    expect(signedPP(-4)).toBe("−4.0 pp");
    expect(signedPP(0)).toBe("0.0 pp");
  });
  it("never shows +0.0 or −0.0 for values that round to zero", () => {
    expect(signedPP(0.04)).toBe("0.0 pp");
    expect(signedPP(-0.04)).toBe("0.0 pp");
  });
});

describe("shareText", () => {
  it("has no money or gambling-prize language", () => {
    const t = shareText("Overconfident Shark", 7.25);
    expect(t).toContain("+7.3 pp");
    expect(t).not.toMatch(/\$|win big|jackpot|prize|cash|bet/i);
  });
});

describe("isClose / signedNumber", () => {
  it("judges closeness on the displayed value, at the Calibrated Pro threshold", async () => {
    const { isClose, signedNumber } = await import("@/app/play/[code]/result-format");
    expect(isClose(9.96)).toBe(true); // shows +10.0
    expect(isClose(10.04)).toBe(true); // also shows +10.0 — same colour as same number
    expect(isClose(10.05001)).toBe(false); // shows +10.1
    expect(isClose(-10)).toBe(true);
    expect(signedNumber(-37.4)).toBe("−37.4");
    expect(signedNumber(3)).toBe("+3.0");
  });
});

describe("wrapLines", () => {
  const measure = (s: string) => s.length; // 1 unit per character
  it("wraps on word boundaries without exceeding the width", async () => {
    const { wrapLines } = await import("@/app/play/[code]/result-format");
    const lines = wrapLines("Big misses in both directions that happened to cancel out", 20, measure);
    expect(lines.join(" ")).toBe("Big misses in both directions that happened to cancel out");
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(20);
  });
  it("keeps a single over-long word on its own line", async () => {
    const { wrapLines } = await import("@/app/play/[code]/result-format");
    expect(wrapLines("a supercalifragilistic b", 5, measure)).toEqual(["a", "supercalifragilistic", "b"]);
  });
});
