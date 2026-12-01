"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { generateSessionCode } from "@/lib/game/session-code";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient, getHost } from "@/lib/supabase/server";
import { createSessionSchema, formValues, hostLoginSchema, type FormState } from "./host-schema";

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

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
