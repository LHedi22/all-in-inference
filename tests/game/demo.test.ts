import { describe, expect, it } from "vitest";
import { HAND_FILES, submitResponseCore } from "@/lib/game";
import { DEMO_CODE, demoSubmitDb, demoTableEnabled } from "@/lib/game/demo";
import { CODE_ALPHABET } from "@/lib/game/session-code";

describe("demo table", () => {
  it("can never collide with a generated join code", () => {
    expect([...DEMO_CODE].every((ch) => CODE_ALPHABET.includes(ch))).toBe(false);
  });

  it("is off unless explicitly enabled", () => {
    expect(demoTableEnabled({})).toBe(false);
    expect(demoTableEnabled({ ALLOW_DEMO_TABLE: "true" })).toBe(false);
    expect(demoTableEnabled({ ALLOW_DEMO_TABLE: "1" })).toBe(true);
  });

  it("scores through the real submit core without storing", async () => {
    const res = await submitResponseCore(
      demoSubmitDb,
      {
        code: DEMO_CODE,
        deviceId: "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e",
        playedBefore: false,
        deviceType: "touch",
        answers: [0, 1, 2, 3, 4].map((handIndex) => ({ handIndex, estimate: 50, decision: "call", timeMs: 4000 })),
      },
      { handFiles: HAND_FILES },
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.result.hands).toHaveLength(5);
  });
});
