import { NextResponse, type NextRequest } from "next/server";
import { sessionCodeSchema } from "@/app/actions/submit-response-schema";
import { HAND_FILES } from "@/lib/game";
import { boardCsv } from "@/lib/game/board";
import { DEMO_CODE, demoTableEnabled } from "@/lib/game/demo";
import { fixtureRows } from "@/lib/game/fixture";
import { loadExportRows } from "@/lib/supabase/board";
import { hasSupabaseEnv } from "@/lib/supabase/env";

function csvResponse(csv: string, code: string) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="all-in-inference-${code}-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}

/** CSV export of every response (incl. flagged, marked) with its answers — host only. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const parsed = sessionCodeSchema.safeParse((await params).code);
  if (!parsed.success) return new NextResponse("Not found", { status: 404 });
  const code = parsed.data;
  const equities = (version: string) => (HAND_FILES[version] ?? HAND_FILES.v1).spots.map((s) => s.trueEquity);

  if (code === DEMO_CODE && demoTableEnabled()) {
    const rows = fixtureRows(60, 244).map((r) => ({ ...r, answers: [] }));
    return csvResponse(boardCsv(rows, equities("v1")), code);
  }
  if (!hasSupabaseEnv()) return new NextResponse("Backend not configured", { status: 503 });

  const data = await loadExportRows(code);
  if (!data) return new NextResponse("Not found", { status: 404 });
  return csvResponse(boardCsv(data.rows, equities(data.session.handSetVersion)), code);
}
