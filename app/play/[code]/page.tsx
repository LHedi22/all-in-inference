import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { sessionCodeSchema } from "@/app/actions/submit-response-schema";
import { RouletteLoader } from "@/components/casino";
import { HAND_FILES } from "@/lib/game";
import { DEMO_CODE, demoTableEnabled } from "@/lib/game/demo";
import { publicSpots } from "@/lib/game/public-spots";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { findPlayableSession } from "@/lib/supabase/sessions";
import { Game } from "./game";
import { TableMessage } from "./table-message";

export const metadata: Metadata = { title: "Take a seat — All-In Inference" };

async function Table({ params }: { params: Promise<{ code: string }> }) {
  await connection(); // session status is live data, never prerendered
  const raw = decodeURIComponent((await params).code);
  const parsed = sessionCodeSchema.safeParse(raw);
  if (!parsed.success) return <TableMessage kind="invalid" code={raw.slice(0, 12)} />;
  const code = parsed.data;

  if (code === DEMO_CODE && demoTableEnabled()) {
    return <Game code={code} title="Practice table" spots={publicSpots(HAND_FILES.v1)} practice />;
  }
  if (!hasSupabaseEnv()) return <TableMessage kind="unavailable" />;

  let session;
  try {
    session = await findPlayableSession(code);
  } catch (e) {
    console.error(e);
    return <TableMessage kind="unavailable" />;
  }
  if (!session) return <TableMessage kind="invalid" code={code} />;
  if (session.status === "closed") return <TableMessage kind="closed" />;
  const file = HAND_FILES[session.handSetVersion];
  if (!file) return <TableMessage kind="unavailable" />;

  // Only the public part of each spot reaches the browser — no true odds.
  return <Game code={code} title={session.title} spots={publicSpots(file)} />;
}

export default function PlayPage({ params }: PageProps<"/play/[code]">) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-4 pt-4 pb-8 sm:pt-8">
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center">
            <RouletteLoader label="Finding your table…" />
          </div>
        }
      >
        <Table params={params} />
      </Suspense>
    </main>
  );
}
