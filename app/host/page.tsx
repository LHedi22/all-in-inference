import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { signOut } from "@/app/actions/host";
import { DecoPanel, NeonMarquee, RouletteLoader } from "@/components/casino";
import { StatSymbol } from "@/components/casino/stat-symbol";
import { Button } from "@/components/ui/button";
import { formatLevel, formatPP } from "@/lib/stats";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getHost } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { CreateSessionForm } from "./create-session-form";

export const metadata: Metadata = { title: "Pit boss — All-In Inference" };

function NotConfigured() {
  return (
    <DecoPanel title="Backend not connected" className="w-full max-w-xl">
      <p className="text-ivory">
        Copy <code className="font-mono text-gold-soft">.env.example</code> to{" "}
        <code className="font-mono text-gold-soft">.env.local</code> and fill in the Supabase URL and
        keys, then restart the dev server.
      </p>
    </DecoPanel>
  );
}

async function HostHome({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await connection(); // env + auth are per request, never prerendered
  if (!hasSupabaseEnv()) return <NotConfigured />;
  const { user, supabase } = await getHost();
  if (!user) redirect("/host/login");
  const { new: newCode } = await searchParams;

  const { data: sessions, error } = await supabase
    .from("sessions")
    .select("id, code, title, status, mu0, p0, alpha, conf_level, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-smoke text-sm">
          Signed in as <span className="font-mono text-ivory">{user.email}</span>
        </p>
        <form action={signOut}>
          <Button type="submit" variant="ghost">
            Sign out
          </Button>
        </form>
      </div>

      <DecoPanel title="Open a table" kicker="Each table is one data-collection session.">
        <CreateSessionForm />
      </DecoPanel>

      <DecoPanel title="Your tables">
        {error ? (
          <p role="alert" className="text-neon-red-text">
            Could not load your tables.
          </p>
        ) : !sessions?.length ? (
          <p className="text-smoke text-center">No tables yet — open one above.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {sessions.map((s) => (
              <li
                key={s.id}
                className={cn(
                  "flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-gold/30 bg-black/40 px-4 py-3",
                  s.code === newCode && "border-gold gold-glow",
                )}
              >
                <span className="font-mono tabular text-3xl font-bold tracking-[0.2em] text-gold">
                  {s.code}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-ivory">{s.title}</span>
                  <span className="text-smoke font-mono text-xs">
                    <StatSymbol base="μ" sub="0" /> {formatPP(s.mu0)} · <StatSymbol base="p" sub="0" />{" "}
                    {s.p0} · <StatSymbol base="α" /> {s.alpha} · {formatLevel(s.conf_level)} CI
                  </span>
                </span>
                <span
                  className={cn(
                    "font-display rounded-full border px-3 py-1 text-xs tracking-[0.12em] uppercase",
                    s.status === "open"
                      ? "border-neon-teal/70 text-neon-teal"
                      : "border-smoke/60 text-smoke",
                  )}
                >
                  {s.status}
                </span>
                <Link
                  href={`/host/${s.code}`}
                  aria-label={`Open dashboard for table ${s.code}`}
                  className="font-display inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm tracking-[0.1em] text-gold-soft uppercase underline-offset-4 hover:underline"
                >
                  Dashboard <span aria-hidden>→</span>
                </Link>
                {s.code === newCode ? (
                  <p role="status" className="w-full text-sm text-gold-soft">
                    Table open. Players join at <span className="font-mono">/play/{s.code}</span>.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </DecoPanel>
    </div>
  );
}

export default function HostPage({ searchParams }: PageProps<"/host">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-8 px-4 py-10">
      <NeonMarquee as="h1" text="PIT BOSS" size="md" subtitle="Host floor" />
      <Suspense fallback={<RouletteLoader label="Opening the pit…" />}>
        <HostHome searchParams={searchParams as Promise<{ new?: string }>} />
      </Suspense>
    </main>
  );
}
