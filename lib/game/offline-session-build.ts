import type { BoardRow } from "./board";
import { fixtureRows } from "./fixture";

export const OFFLINE_SEED = 244;
export const OFFLINE_N = 60;

export interface OfflineSession {
  session: { title: string; mu0: number; p0: number; alpha: number; conf: number };
  rows: BoardRow[];
}

/** What `pnpm fixture` writes to fixtures/offline-session.json. */
export function buildOfflineSession(): OfflineSession {
  return {
    session: { title: "Offline rehearsal", mu0: 0, p0: 0.5, alpha: 0.05, conf: 0.95 },
    rows: fixtureRows(OFFLINE_N, OFFLINE_SEED),
  };
}
