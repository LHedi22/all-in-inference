import type { SupabaseClient } from "@supabase/supabase-js";
import type { InsertError, SubmitDb } from "../game/submit";
import type { Database } from "./database.types";

/** Postgres error → submit error. 23505 = unique violation (same device, same session). */
export function mapInsertError(err: { code?: string; message?: string }): InsertError {
  if (err.code === "23505") return "already_played";
  if (err.code === "P0001" || /session_closed/.test(err.message ?? "")) return "session_closed";
  return "server_error";
}

/** SubmitDb backed by a service-role client. Server-side only (used by the action and scripts). */
export function supabaseSubmitDb(admin: SupabaseClient<Database>): SubmitDb {
  return {
    async findSessionByCode(code) {
      const { data, error } = await admin
        .from("sessions")
        .select("id, status, hand_set_version")
        .eq("code", code)
        .maybeSingle();
      if (error) throw new Error(`Session lookup failed: ${error.message}`);
      return data ? { id: data.id, status: data.status, handSetVersion: data.hand_set_version } : null;
    },
    async insertResponse(row) {
      const { data, error } = await admin.rpc("submit_response", {
        p_session_id: row.sessionId,
        p_device_id: row.deviceId,
        p_mean_error: row.meanError,
        p_key_decision_correct: row.keyDecisionCorrect,
        p_played_before: row.playedBefore,
        p_device_type: row.deviceType,
        p_flagged: row.flagged,
        p_answers: row.answers.map((a) => ({
          hand_index: a.handIndex,
          estimate: a.estimate,
          decision: a.decision,
          time_ms: a.timeMs,
        })),
      });
      if (error) return { ok: false, error: mapInsertError(error) };
      return { ok: true, id: data };
    },
  };
}
