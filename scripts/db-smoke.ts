/**
 * End-to-end check against a real Supabase project (M4 "Done when").
 *   pnpm db:smoke <CODE>      CODE = an open table created on /host
 *
 * 1. Submits a response through the same core as the Server Action (service role).
 * 2. Reads it back and checks the derived values against a local recomputation.
 * 3. Checks the same device cannot play twice.
 * 4. Checks the anon key cannot insert, cannot read device_id / answers / sessions.
 * Leaves one test row in the session (flagged as rushed so it is excluded by default).
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { HAND_FILES, scoreAnswers, submitResponseCore, type AnswerInput } from "../lib/game";
import type { Database } from "../lib/supabase/database.types";
import { supabaseSubmitDb } from "../lib/supabase/submit-db";

const code = process.argv[2]?.toUpperCase();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!code || !url || !anonKey || !serviceKey) {
  console.error("Usage: pnpm db:smoke <CODE>  (needs .env.local with the three Supabase variables)");
  process.exit(2);
}

const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });
const anon = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

async function main() {
  const deviceId = randomUUID();
  // Rushed on purpose (< 1.5 s on every hand) so the test row is flagged and excluded by default.
  const answers: AnswerInput[] = [72, 40, 35, 50, 30].map((estimate, handIndex) => ({
    handIndex,
    estimate,
    decision: handIndex % 2 ? "fold" : "call",
    timeMs: 900,
  }));
  const input = { code: code!, deviceId, playedBefore: false, deviceType: "mouse" as const, answers };

  const res = await submitResponseCore(supabaseSubmitDb(admin), input, { handFiles: HAND_FILES });
  check("submit succeeds", res.ok, res.ok ? "" : `${res.error}: ${res.message}`);
  if (!res.ok) return;

  const { data: row, error } = await admin
    .from("responses")
    .select("id, mean_error, key_decision_correct, flagged, device_type, played_before, session_id, sessions(hand_set_version)")
    .eq("device_id", deviceId)
    .single();
  check("row is stored", !error && !!row, error?.message);
  if (!row) return;

  const version = (row.sessions as unknown as { hand_set_version: string } | null)?.hand_set_version ?? "v1";
  const expected = scoreAnswers(HAND_FILES[version], answers);
  check(
    "mean_error recomputed on the server",
    Math.abs(Number(row.mean_error) - expected.meanError) < 1e-9,
    `stored ${row.mean_error}, expected ${expected.meanError}`,
  );
  check("key_decision_correct", row.key_decision_correct === expected.keyDecisionCorrect);
  check("flagged (rushed test row)", row.flagged === true);

  const { count } = await admin
    .from("answers")
    .select("*", { count: "exact", head: true })
    .eq("response_id", row.id);
  check("5 answers stored", count === 5, `got ${count}`);

  const again = await submitResponseCore(supabaseSubmitDb(admin), input, { handFiles: HAND_FILES });
  check("same device cannot play twice", !again.ok && again.error === "already_played");

  const forged = await anon.from("responses").insert({
    session_id: row.session_id,
    device_id: randomUUID(),
    mean_error: -50,
    key_decision_correct: true,
    played_before: false,
    device_type: "touch",
  });
  check("anon cannot insert responses", !!forged.error, forged.error?.message ?? "insert was allowed!");

  const rpc = await anon.rpc("submit_response", {
    p_session_id: row.session_id,
    p_device_id: randomUUID(),
    p_mean_error: 0,
    p_key_decision_correct: true,
    p_played_before: false,
    p_device_type: "touch",
    p_flagged: false,
    p_answers: [],
  });
  check("anon cannot call submit_response", !!rpc.error, rpc.error?.message ?? "call was allowed!");

  const dev = await anon.from("responses").select("device_id").limit(1);
  check("anon cannot read device_id", !!dev.error, dev.error?.message ?? "device_id readable!");

  const ans = await anon.from("answers").select("*").limit(1);
  check("anon cannot read answers", !!ans.error || (ans.data?.length ?? 0) === 0, ans.error?.message);

  const ses = await anon.from("sessions").select("*").limit(1);
  check("anon cannot read sessions", !!ses.error || (ses.data?.length ?? 0) === 0, ses.error?.message);

  const ok = await anon
    .from("responses")
    .select("id, mean_error, key_decision_correct, flagged")
    .eq("id", row.id);
  check("anon can read analytic columns", !ok.error && ok.data?.length === 1, ok.error?.message);
}

main()
  .catch((e) => {
    console.error(e);
    failures++;
  })
  .finally(() => {
    console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
    process.exit(failures ? 1 : 0);
  });
