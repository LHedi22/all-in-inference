"use server";

import { headers } from "next/headers";
import { ERROR_MESSAGES, HAND_FILES, submitResponseCore, type SubmitResponse } from "@/lib/game";
import { DEMO_CODE, demoSubmitDb, demoTableEnabled } from "@/lib/game/demo";
import { createRateLimiter } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseSubmitDb } from "@/lib/supabase/submit-db";
import { submitResponseSchema } from "./submit-response-schema";

/** 10 submissions per minute per IP. The IP is used only in memory, never stored. */
/**
 * 120 per IP per minute: a whole class on campus Wi-Fi shares one public IP and finishes at
 * about the same time. Repeat plays are stopped by unique (session_id, device_id) instead.
 */
const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * The only way a response gets written. The client sends raw answers; mean_error,
 * key_decision_correct and flags are recomputed here from the hand file.
 */
export async function submitResponse(raw: unknown): Promise<SubmitResponse> {
  const parsed = submitResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input", message: ERROR_MESSAGES.invalid_input };
  }
  if (!limiter.hit(await clientIp())) {
    return { ok: false, error: "rate_limited", message: ERROR_MESSAGES.rate_limited };
  }
  try {
    const db =
      parsed.data.code === DEMO_CODE && demoTableEnabled()
        ? demoSubmitDb // practice table: scored, never stored
        : supabaseSubmitDb(createAdminClient());
    return await submitResponseCore(db, parsed.data, {
      handFiles: HAND_FILES,
    });
  } catch (e) {
    console.error("submitResponse failed", e);
    return { ok: false, error: "server_error", message: ERROR_MESSAGES.server_error };
  }
}
