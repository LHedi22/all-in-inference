import { describe, expect, it } from "vitest";
import { meanChecks, propChecks, type Check } from "@/lib/stats";

const byId = (cs: Check[], id: string) => cs.find((c) => c.id === id);

describe("meanChecks", () => {
  it("n >= 30 passes the sample-size check", () => {
    const xs = Array.from({ length: 30 }, (_, i) => i % 7);
    expect(byId(meanChecks(xs), "sample-size")?.ok).toBe(true);
  });

  it("n < 30 warns", () => {
    expect(byId(meanChecks([1, 2, 3]), "sample-size")?.ok).toBe(false);
  });

  it("flags values more than 3 SD from the mean", () => {
    const xs = [...Array.from({ length: 30 }, () => 0), ...Array.from({ length: 30 }, () => 1), 40];
    const c = byId(meanChecks(xs), "outliers");
    expect(c?.ok).toBe(false);
    expect(c?.detail).toMatch(/1 value/);
  });

  it("says the outlier rule is not informative for n ≤ 10", () => {
    const c = byId(meanChecks([0, 0, 0, 0, 0, 0, 0, 0, 0, 100]), "outliers");
    expect(c?.ok).toBe(true);
    expect(c?.detail).toMatch(/not informative/);
  });

  it("no outliers in well-behaved data", () => {
    expect(byId(meanChecks([1, 2, 3, 4, 5, 6]), "outliers")?.ok).toBe(true);
  });
});

describe("propChecks", () => {
  it("uses singular nouns for a count of one", () => {
    const one = byId(propChecks(1, 7, 0.5), "ci-success-failure")?.detail;
    expect(one).toMatch(/^1 success and 6 failures:/);
    const oneFail = byId(propChecks(6, 7, 0.5), "ci-success-failure")?.detail;
    expect(oneFail).toMatch(/^6 successes and 1 failure:/);
  });

  it("checks n·p̂ and n(1−p̂) for the CI and n·p₀, n(1−p₀) for the test", () => {
    const cs = propChecks(12, 40, 0.5); // successes 12, failures 28; n·p0 = 20
    expect(byId(cs, "ci-success-failure")?.ok).toBe(true);
    expect(byId(cs, "test-success-failure")?.ok).toBe(true);
  });

  it("fails when expected counts are below 10", () => {
    const cs = propChecks(9, 15, 0.5); // failures 6, n·p0 = 7.5
    expect(byId(cs, "ci-success-failure")?.ok).toBe(false);
    expect(byId(cs, "test-success-failure")?.ok).toBe(false);
  });

  it("boundary: n·(1−p₀) = 10 passes despite floating-point rounding", () => {
    expect(byId(propChecks(50, 100, 0.9), "test-success-failure")?.ok).toBe(true);
  });

  it("boundary: exactly 10 passes", () => {
    const cs = propChecks(10, 20, 0.5);
    expect(byId(cs, "ci-success-failure")?.ok).toBe(true);
    expect(byId(cs, "test-success-failure")?.ok).toBe(true);
  });
});
