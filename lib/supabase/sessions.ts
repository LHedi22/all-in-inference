import "server-only";
import { createAdminClient } from "./admin";

export interface PlayableSession {
  title: string;
  status: "open" | "closed";
  handSetVersion: string;
}

/** Looks up a table by join code for the player page (sessions are not readable by anon). */
export async function findPlayableSession(code: string): Promise<PlayableSession | null> {
  const { data, error } = await createAdminClient()
    .from("sessions")
    .select("title, status, hand_set_version")
    .eq("code", code)
    .maybeSingle();
  if (error) throw new Error(`Session lookup failed: ${error.message}`);
  return data ? { title: data.title, status: data.status, handSetVersion: data.hand_set_version } : null;
}
