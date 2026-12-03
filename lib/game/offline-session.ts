import { z } from "zod";
import data from "../../fixtures/offline-session.json";
import type { OfflineSession } from "./offline-session-build";

export { buildOfflineSession, OFFLINE_N, OFFLINE_SEED, type OfflineSession } from "./offline-session-build";

const rowSchema = z.object({
  id: z.string(),
  mean_error: z.number().min(-100).max(100),
  key_decision_correct: z.boolean(),
  flagged: z.boolean(),
  played_before: z.boolean(),
  device_type: z.enum(["touch", "mouse"]),
  created_at: z.string(),
});

const schema = z.object({
  session: z.object({ title: z.string(), mu0: z.number(), p0: z.number(), alpha: z.number(), conf: z.number() }),
  rows: z.array(rowSchema),
});

/**
 * Seeded fake class for the live demo when Wi-Fi fails: bundled into the page, so the board can
 * switch to it without any network. Never mixed with real data.
 */
export const OFFLINE_SESSION: OfflineSession = schema.parse(data);
