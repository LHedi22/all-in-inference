import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("allows up to `limit` hits per window, then blocks", () => {
    let now = 0;
    const rl = createRateLimiter({ limit: 3, windowMs: 1000, now: () => now });
    expect([rl.hit("a"), rl.hit("a"), rl.hit("a"), rl.hit("a")]).toEqual([true, true, true, false]);
    expect(rl.hit("b")).toBe(true); // keys are independent
    now = 1001;
    expect(rl.hit("a")).toBe(true); // window slid
  });

  it("is a sliding window, not a fixed one", () => {
    let now = 0;
    const rl = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });
    rl.hit("a");
    now = 600;
    rl.hit("a");
    now = 1001; // first hit expired, second still inside
    expect(rl.hit("a")).toBe(true);
    expect(rl.hit("a")).toBe(false);
  });

  it("evicts idle keys so memory stays bounded", () => {
    const now = 0;
    const rl = createRateLimiter({ limit: 1, windowMs: 100, now: () => now, maxKeys: 2 });
    rl.hit("a");
    rl.hit("b");
    rl.hit("c");
    expect(rl.size()).toBeLessThanOrEqual(2);
  });
});
