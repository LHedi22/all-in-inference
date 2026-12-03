import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { sessionCodeSchema } from "@/app/actions/submit-response-schema";
import { DecoPanel, RouletteLoader } from "@/components/casino";
import { DEMO_CODE, demoTableEnabled } from "@/lib/game/demo";
import { OFFLINE_SESSION } from "@/lib/game/offline-session";
import { loadHostBoard } from "@/lib/supabase/board";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { siteOrigin } from "@/lib/site-url";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Pit Boss Board — All-In Inference" };

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <DecoPanel title={title} className="w-full max-w-lg">
        <p className="text-center text-ivory">{body}</p>
      </DecoPanel>
    </main>
  );
}

async function Board({ params }: { params: Promise<{ code: string }> }) {
  await connection(); // live data, per request
  const parsed = sessionCodeSchema.safeParse(decodeURIComponent((await params).code));
  if (!parsed.success) return <Message title="No such table" body="That table code isn't valid." />;
  const code = parsed.data;
  const joinUrl = `${await siteOrigin()}/play/${code}`;

  if (code === DEMO_CODE && demoTableEnabled()) {
    return (
      <Dashboard
        demo
        joinUrl={joinUrl}
        initialRows={OFFLINE_SESSION.rows.slice(0, 24)}
        session={{ id: "demo", code, title: "Rehearsal table", status: "open", mu0: 0, p0: 0.5, alpha: 0.05, conf: 0.95 }}
      />
    );
  }
  if (!hasSupabaseEnv()) {
    return <Message title="Backend not connected" body="Add the Supabase keys to .env.local and restart the server." />;
  }

  const loaded = await loadHostBoard(code);
  if (loaded.kind === "signed-out") redirect("/host/login");
  if (loaded.kind === "not-found") {
    return <Message title="No such table" body="There's no table with that code among your tables." />;
  }
  return <Dashboard session={loaded.session} initialRows={loaded.rows} joinUrl={joinUrl} />;
}

export default function BoardPage({ params }: PageProps<"/host/[code]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <RouletteLoader label="Opening the board…" />
        </div>
      }
    >
      <Board params={params} />
    </Suspense>
  );
}
