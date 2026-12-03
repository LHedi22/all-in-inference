import { describe, expect, it } from "vitest";
import { chipClack, cardFlick, encodeWav, SFX, SFX_RATE } from "@/lib/sfx/synth";

const peak = (xs: Float32Array) => xs.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

describe("original sound effects (synthesised, no third-party audio)", () => {
  for (const [name, make, maxMs] of [
    ["card flick", cardFlick, 120],
    ["chip clack", chipClack, 200],
  ] as const) {
    it(`${name}: seeded, short, below full scale and silent at both ends`, () => {
      const a = make(7);
      expect(a).toEqual(make(7));
      expect(a).not.toEqual(make(8));
      expect(a.length).toBeLessThanOrEqual((SFX_RATE * maxMs) / 1000);
      expect(a.length).toBeGreaterThan((SFX_RATE * 30) / 1000);
      const p = peak(a);
      expect(p).toBeGreaterThan(0.3);
      expect(p).toBeLessThanOrEqual(0.8);
      expect(Math.abs(a[0])).toBeLessThan(0.05); // no click on start
      expect(peak(a.slice(-32))).toBeLessThan(0.01); // decays to silence
    });
  }

  it("lists one file per effect", () => {
    expect(Object.keys(SFX).sort()).toEqual(["clack", "flick"]);
  });
});

describe("encodeWav", () => {
  it("writes a valid 16-bit mono PCM header and clamps samples", () => {
    const bytes = encodeWav(new Float32Array([0, 1, -1, 2, -0.5]), 22050);
    const v = new DataView(bytes.buffer);
    const tag = (o: number) => String.fromCharCode(...bytes.slice(o, o + 4));
    expect(tag(0)).toBe("RIFF");
    expect(v.getUint32(4, true)).toBe(36 + 10);
    expect(tag(8)).toBe("WAVE");
    expect(tag(12)).toBe("fmt ");
    expect(v.getUint16(20, true)).toBe(1); // PCM
    expect(v.getUint16(22, true)).toBe(1); // mono
    expect(v.getUint32(24, true)).toBe(22050);
    expect(v.getUint32(28, true)).toBe(44100); // byte rate
    expect(v.getUint16(34, true)).toBe(16);
    expect(tag(36)).toBe("data");
    expect(v.getUint32(40, true)).toBe(10);
    expect([0, 1, 2, 3, 4].map((i) => v.getInt16(44 + 2 * i, true))).toEqual([0, 32767, -32768, 32767, -16384]);
  });
});
