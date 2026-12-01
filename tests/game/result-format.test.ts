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
