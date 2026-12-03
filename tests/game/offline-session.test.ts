import { describe, expect, it } from "vitest";
import { computeBoard } from "@/lib/game/board";
import { fixtureRows } from "@/lib/game/fixture";
import { OFFLINE_SESSION, OFFLINE_SEED, OFFLINE_N, buildOfflineSession } from "@/lib/game/offline-session";

describe("offline rehearsal session (fixtures/offline-session.json)", () => {
  it("is exactly what the seeded generator produces (regenerate with pnpm fixture)", () => {
    expect(OFFLINE_SESSION).toEqual(buildOfflineSession());
    expect(OFFLINE_SESSION.rows).toEqual(fixtureRows(OFFLINE_N, OFFLINE_SEED));
  });

  it("is a plausible class: 60 players, some flagged, a working board", () => {
    const { rows, session } = OFFLINE_SESSION;
    expect(rows).toHaveLength(60);
    expect(new Set(rows.map((r) => r.id)).size).toBe(60);
    const flagged = rows.filter((r) => r.flagged).length;
    expect(flagged).toBeGreaterThan(0);
    expect(flagged).toBeLessThan(15);
    const board = computeBoard(rows, session, false);
    expect(board.n).toBe(60 - flagged);
    expect(board.mean.pValue).not.toBeNull();
    expect(board.prop.pValue).not.toBeNull();
  });

  it("uses the default hypotheses", () => {
    expect(OFFLINE_SESSION.session).toEqual({ title: "Offline rehearsal", mu0: 0, p0: 0.5, alpha: 0.05, conf: 0.95 });
  });
});
