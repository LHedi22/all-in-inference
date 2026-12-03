import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { sessionCodeSchema } from "@/app/actions/submit-response-schema";
import { DecoPanel, RouletteLoader } from "@/components/casino";
import { HAND_FILES } from "@/lib/game";
import { DEMO_CODE, demoTableEnabled } from "@/lib/game/demo";
import { OFFLINE_SESSION } from "@/lib/game/offline-session";
import { loadHostBoard } from "@/lib/supabase/board";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { Lab, type LabSpot } from "./lab";

export const metadata: Metadata = { title: "The Back Room — All-In Inference" };

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <DecoPanel title={title} className="w-full max-w-lg">
        <p className="text-center text-ivory">{body}</p>
      </DecoPanel>
    </main>
  );
}

function spotsFor(version: string): LabSpot[] {
  const file = HAND_FILES[version] ?? HAND_FILES.v1;
  return file.spots.map((s) => ({ index: s.index, hero: [...s.hero], board: [...s.board], trueEquity: s.trueEquity }));
}

async function BackRoom({ params }: { params: Promise<{ code: string }> }) {
  await connection(); // class data, per request
  const parsed = sessionCodeSchema.safeParse(decodeURIComponent((await params).code));
  if (!parsed.success) return <Message title="No such table" body="That table code isn't valid." />;
  const code = parsed.data;

  if (code === DEMO_CODE && demoTableEnabled()) {
    const rows = OFFLINE_SESSION.rows.filter((r) => !r.flagged);
    return (
      <Lab
        code={code}
        title="Rehearsal table"
        classErrors={rows.map((r) => r.mean_error)}
        mu0={0}
        alpha={0.05}
        conf={0.95}
        spots={spotsFor("v1")}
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
  const { session, rows } = loaded;
  return (
    <Lab
      code={code}
      title={session.title}
      classErrors={rows.filter((r) => !r.flagged).map((r) => r.mean_error)}
      mu0={session.mu0}
      alpha={session.alpha}
      conf={session.conf}
      spots={spotsFor(session.handSetVersion)}
    />
  );
}

export default function LabPage({ params }: PageProps<"/host/[code]/lab">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <RouletteLoader label="Opening the back room…" />
        </div>
      }
    >
      <BackRoom params={params} />
    </Suspense>
  );
}
