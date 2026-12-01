import "server-only";
import type { BoardRow, ExportRow } from "../game/board";
import { getHost } from "./server";

export interface HostSession {
  id: string;
  code: string;
  title: string;
  status: "open" | "closed";
  handSetVersion: string;
  mu0: number;
  p0: number;
  alpha: number;
  conf: number;
}

const ROW_COLUMNS = "id, mean_error, key_decision_correct, flagged, played_before, device_type, created_at";

type LoadResult =
  | { kind: "signed-out" }
  | { kind: "not-found" }
  | { kind: "ok"; session: HostSession; rows: BoardRow[] };

/** The host's own session by code (RLS hides other hosts' sessions) and its responses. */
export async function loadHostBoard(code: string): Promise<LoadResult> {
  const { user, supabase } = await getHost();
  if (!user) return { kind: "signed-out" };
  const { data: s, error } = await supabase
    .from("sessions")
    .select("id, code, title, status, hand_set_version, mu0, p0, alpha, conf_level")
    .eq("code", code)
    .maybeSingle();
  if (error) throw new Error(`Session load failed: ${error.message}`);
  if (!s) return { kind: "not-found" };
  const { data: rows, error: rowsError } = await supabase
    .from("responses")
    .select(ROW_COLUMNS)
    .eq("session_id", s.id)
    .order("created_at", { ascending: true });
  if (rowsError) throw new Error(`Responses load failed: ${rowsError.message}`);
  return {
    kind: "ok",
    session: {
      id: s.id,
      code: s.code,
      title: s.title,
      status: s.status,
      handSetVersion: s.hand_set_version,
      mu0: Number(s.mu0),
      p0: Number(s.p0),
      alpha: Number(s.alpha),
      conf: Number(s.conf_level),
    },
    rows: (rows ?? []).map((r) => ({ ...r, mean_error: Number(r.mean_error) })),
  };
}

/** Responses with their answers, for the CSV export (host only, via RLS). */
export async function loadExportRows(code: string): Promise<{ session: HostSession; rows: ExportRow[] } | null> {
  const loaded = await loadHostBoard(code);
  if (loaded.kind !== "ok") return null;
  const { supabase } = await getHost();
  const { data, error } = await supabase
    .from("responses")
    .select(`${ROW_COLUMNS}, answers(hand_index, estimate, decision, time_ms)`)
    .eq("session_id", loaded.session.id)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Export load failed: ${error.message}`);
  return {
    session: loaded.session,
    rows: (data ?? []).map((r) => ({ ...r, mean_error: Number(r.mean_error), answers: r.answers ?? [] })),
  };
}
