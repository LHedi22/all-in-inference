"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { generateSessionCode } from "@/lib/game/session-code";
import { siteOrigin } from "@/lib/site-url";
import { sessionCodeSchema } from "./submit-response-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient, getHost } from "@/lib/supabase/server";
import { createSessionSchema, formValues, hostLoginSchema, type FormState } from "./host-schema";

/** Emails the host a magic sign-in link. */
export async function sendMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = hostLoginSchema.safeParse({ email: formData.get("email") });
  const values = formValues(formData);
  if (!parsed.success) {
    return { status: "error", message: "Enter a valid email address.", values };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=/host` },
  });
  if (error) {
    console.error("signInWithOtp failed", error.message);
    return { status: "error", message: "Could not send the link. Try again in a minute.", values };
  }
  return { status: "sent", email: parsed.data.email };
}

const MAX_CODE_ATTEMPTS = 6;

/** Creates a session owned by the signed-in host, then shows it on /host. */
export async function createSession(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await getHost();
  if (!user) redirect("/host/login");

  const values = formValues(formData);
  const parsed = createSessionSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }
  const { title, mu0, p0, alpha, conf } = parsed.data;
  const admin = createAdminClient();

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateSessionCode();
    const { error } = await admin.from("sessions").insert({
      code,
      title,
      host_id: user.id,
      mu0,
      p0,
      alpha,
      conf_level: conf,
    });
    if (!error) redirect(`/host?new=${code}`);
    if (error.code !== "23505") {
      console.error("createSession failed", error.message);
      return { status: "error", message: "Could not open the table. Please try again.", values };
    }
    // code collision → try another code
  }
  return { status: "error", message: "Could not find a free table code. Please try again.", values };
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/host/login");
}

/** Closes a table: no new responses are accepted, n is frozen. Scoped to the signed-in host's own sessions. */
export async function closeSession(code: string): Promise<{ ok: boolean; message?: string }> {
  const parsed = sessionCodeSchema.safeParse(code);
  if (!parsed.success) return { ok: false, message: "That table code isn't valid." };
  const { user } = await getHost();
  if (!user) return { ok: false, message: "Your sign-in expired. Sign in again to close the table." };
  const { data, error } = await createAdminClient()
    .from("sessions")
    .update({ status: "closed" })
    .eq("code", parsed.data)
    .eq("host_id", user.id)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("closeSession failed", error.message);
    return { ok: false, message: "Could not close the table. Please try again." };
  }
  return { ok: true };
}
