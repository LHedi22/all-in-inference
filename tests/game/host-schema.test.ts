import { describe, expect, it } from "vitest";
import { createSessionSchema, formValues, hostLoginSchema } from "@/app/actions/host-schema";
import { CODE_ALPHABET, generateSessionCode } from "@/lib/game/session-code";
import { mulberry32 } from "@/lib/random";

describe("generateSessionCode", () => {
  it("makes 4-character codes from an unambiguous alphabet", () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 500; i++) {
      const code = generateSessionCode(() => rng());
      expect(code).toMatch(/^[A-Z0-9]{4}$/);
      for (const ch of code) expect(CODE_ALPHABET).toContain(ch);
    }
    for (const ambiguous of ["0", "O", "1", "I"]) expect(CODE_ALPHABET).not.toContain(ambiguous);
  });

  it("uses crypto randomness by default", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateSessionCode()));
    expect(codes.size).toBeGreaterThan(45);
  });
});

describe("createSessionSchema", () => {
  const form = { title: "MATH244 — Week 14", mu0: "0", p0: "0.5", alpha: "0.05", conf: "0.95" };

  it("coerces form strings to numbers", () => {
    expect(createSessionSchema.parse(form)).toEqual({
      title: "MATH244 — Week 14",
      mu0: 0,
      p0: 0.5,
      alpha: 0.05,
      conf: 0.95,
    });
  });

  it.each([
    ["empty title", { title: "  " }],
    ["long title", { title: "x".repeat(81) }],
    ["p0 = 1", { p0: "1" }],
    ["p0 = 0", { p0: "0" }],
    ["alpha too big", { alpha: "0.5" }],
    ["conf too low", { conf: "0.5" }],
    ["conf = 1", { conf: "1" }],
    ["mu0 out of range", { mu0: "150" }],
    ["mu0 not a number", { mu0: "abc" }],
    ["blank mu0 (not silently 0)", { mu0: "  " }],
    ["conf typed as a percentage", { conf: "95" }],
  ])("rejects %s", (_, over) => {
    expect(createSessionSchema.safeParse({ ...form, ...over }).success).toBe(false);
  });
});

describe("createSessionSchema messages", () => {
  const form = { title: "T", mu0: "0", p0: "0.5", alpha: "0.05", conf: "0.95" };
  const msg = (over: object) => {
    const r = createSessionSchema.safeParse({ ...form, ...over });
    return r.success ? null : r.error.issues[0].message;
  };
  it("are friendly, one per field, and say the expected format", () => {
    expect(msg({ mu0: "" })).toBe("Enter a number from −50 to 50 pp (0 = calibrated)");
    expect(msg({ mu0: "x" })).toBe("Enter a number from −50 to 50 pp (0 = calibrated)");
    expect(msg({ conf: "95" })).toBe("Enter a decimal from 0.80 to 0.999 (e.g. 0.95)");
    expect(msg({ p0: "1" })).toBe("Enter a decimal strictly between 0 and 1 (e.g. 0.5)");
    expect(msg({ alpha: "0.5" })).toBe("Enter a decimal from 0.001 to 0.2 (e.g. 0.05)");
  });
  it("accepts negative mu0 and boundary values", () => {
    expect(createSessionSchema.parse({ ...form, mu0: "-50", alpha: "0.2", conf: "0.999" }).mu0).toBe(-50);
  });
});

describe("formValues", () => {
  it("keeps string fields and drops React's internal $ACTION keys and files", () => {
    const fd = new FormData();
    fd.set("title", "Week 14");
    fd.set("$ACTION_ID_abc", "");
    fd.set("file", new Blob(["x"]));
    expect(formValues(fd)).toEqual({ title: "Week 14" });
  });
});

describe("hostLoginSchema", () => {
  it("accepts and normalises an email", () => {
    expect(hostLoginSchema.parse({ email: "  Host@Example.com " }).email).toBe("host@example.com");
  });
  it("rejects a non-email", () => {
    expect(hostLoginSchema.safeParse({ email: "nope" }).success).toBe(false);
  });
});
