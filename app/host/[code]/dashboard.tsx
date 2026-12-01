"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { closeSession } from "@/app/actions/host";
import { NeonMarquee, ScoreTile } from "@/components/casino";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Toggle } from "@/components/ui/toggle";
import { computeBoard, upsertRow, type BoardRow } from "@/lib/game/board";
import { fixtureRows } from "@/lib/game/fixture";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { MeanPanel, PropPanel } from "./panels";

export interface DashboardSession {
  id: string;
  code: string;
  title: string;
  status: "open" | "closed";
  mu0: number;
  p0: number;
  alpha: number;
  conf: number;
}

interface DashboardProps {
  session: DashboardSession;
  initialRows: BoardRow[];
  joinUrl: string;
  /** Rehearsal mode: fixture rows arrive on a timer instead of Realtime. */
  demo?: boolean;
}

type Live = "connecting" | "live" | "offline" | "demo" | "closed";

/** Rows from Supabase Realtime payloads (numeric columns may arrive as strings). */
function toRow(r: Record<string, unknown>): BoardRow {
  return {
    id: String(r.id),
    mean_error: Number(r.mean_error),
    key_decision_correct: Boolean(r.key_decision_correct),
    flagged: Boolean(r.flagged),
    played_before: Boolean(r.played_before),
    device_type: r.device_type === "mouse" ? "mouse" : "touch",
    created_at: String(r.created_at),
  };
}

export function Dashboard({ session, initialRows, joinUrl, demo }: DashboardProps) {
  const [rows, setRows] = useState(initialRows);
  const [includeFlagged, setIncludeFlagged] = useState(false);
  const [projector, setProjector] = useState(false);
  const [status, setStatus] = useState(session.status);
  const [live, setLive] = useState<Live>(demo ? "demo" : session.status === "closed" ? "closed" : "connecting");
  const [closeError, setCloseError] = useState<string | null>(null);
  const [closing, startClosing] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Live updates: Supabase Realtime (RLS: the signed-in host only receives their own session's rows).
  useEffect(() => {
    if (demo) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`board-${session.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "responses", filter: `session_id=eq.${session.id}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = String((payload.old as { id?: string }).id);
            setRows((rs) => rs.filter((r) => r.id !== id));
          } else {
            setRows((rs) => upsertRow(rs, toRow(payload.new as Record<string, unknown>)));
          }
        },
      )
      .subscribe((s) => {
        if (s === "SUBSCRIBED") setLive((l) => (l === "closed" ? l : "live"));
        else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") setLive((l) => (l === "closed" ? l : "offline"));
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [demo, session.id]);

  // Rehearsal: a new fixture player every 2.5 s, up to 60.
  useEffect(() => {
    if (!demo || status === "closed") return;
    const all = fixtureRows(60, 244);
    const t = setInterval(() => {
      setRows((rs) => (rs.length >= all.length ? rs : upsertRow(rs, all[rs.length])));
    }, 2500);
    return () => clearInterval(t);
  }, [demo, status]);

  // Projector mode follows the browser's full-screen state (Esc exits both).
  useEffect(() => {
    const onChange = () => setProjector(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleProjector() {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setProjector(false);
    } else {
      setProjector(true);
      await rootRef.current?.requestFullscreen?.().catch(() => {});
    }
  }

  function confirmClose() {
    setCloseError(null);
    startClosing(async () => {
      const res = demo ? { ok: true } : await closeSession(session.code);
      if (res.ok) {
        setStatus("closed");
        setLive("closed");
        setConfirmOpen(false);
      } else {
        setCloseError(("message" in res && res.message) || "Could not close the table.");
      }
    });
  }

  const board = useMemo(
    () => computeBoard(rows, { mu0: session.mu0, p0: session.p0, alpha: session.alpha, conf: session.conf }, includeFlagged),
    [rows, session.mu0, session.p0, session.alpha, session.conf, includeFlagged],
  );
  const size = projector ? "projector" : "md";
  const flaggedCount = rows.filter((r) => r.flagged).length;

  const liveLabel: Record<Live, string> = {
    connecting: "Connecting…",
    live: "Live",
    offline: "Reconnecting…",
    demo: "Rehearsal data",
    closed: "Table closed — n frozen",
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "bg-casino-floor flex w-full flex-col gap-6 overflow-y-auto",
        projector ? "min-h-screen px-8 py-6" : "mx-auto max-w-[1600px] px-4 py-6",
      )}
    >
      {/* Header: title, QR, live counter */}
      <header className="grid items-center gap-6 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-col items-center gap-3 lg:items-start">
          <NeonMarquee as="h1" text="PIT BOSS BOARD" size={projector ? "lg" : "md"} subtitle={session.title} />
          <p
            role="status"
            className={cn(
              "flex items-center gap-2 font-display tracking-[0.12em] uppercase",
              projector ? "text-xl" : "text-sm",
              live === "live" || live === "demo" ? "text-neon-teal" : live === "closed" ? "text-gold-soft" : "text-smoke",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "inline-block size-3 rounded-full",
                live === "live" || live === "demo"
                  ? "animate-pulse-glow bg-neon-teal shadow-[0_0_10px_var(--neon-teal)]"
                  : live === "closed"
                    ? "bg-gold"
                    : "bg-smoke",
              )}
            />
            {liveLabel[live]}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5">
          <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-gold bg-black/60 p-4 shadow-[0_0_30px_rgb(212_175_55/0.25)]">
            <p className={cn("font-display tracking-[0.2em] text-gold", projector ? "text-2xl" : "text-base")}>
              SCAN TO PLAY
            </p>
            {status === "open" ? (
              <div className="rounded-lg bg-ivory p-2">
                <QRCodeSVG
                  value={joinUrl}
                  size={projector ? 240 : 168}
                  bgColor="#f5f0e1"
                  fgColor="#0a0a0f"
                  level="M"
                  title={`Join link ${joinUrl}`}
                />
              </div>
            ) : (
              <p className="font-display px-6 py-10 text-xl tracking-[0.12em] text-gold-soft">TABLE CLOSED</p>
            )}
            <p className={cn("font-mono tracking-[0.3em] text-ivory", projector ? "text-4xl" : "text-2xl")}>
              {session.code}
            </p>
            <p className={cn("font-mono text-smoke", projector ? "text-lg" : "text-xs")}>{joinUrl.replace(/^https?:\/\//, "")}</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <ScoreTile label="players" value={String(board.total)} size={projector ? "projector" : "md"} />
            <p className={cn("text-smoke", projector ? "text-lg" : "text-sm")}>
              {board.excluded > 0
                ? `${board.excluded} flagged excluded · n = ${board.n}`
                : includeFlagged && flaggedCount > 0
                  ? `incl. ${flaggedCount} flagged · n = ${board.n}`
                  : `n = ${board.n}`}
            </p>
          </div>
        </div>
      </header>

      {/* Controls */}
      <div className={cn("flex flex-wrap items-center justify-center gap-3", projector && "opacity-70 hover:opacity-100")}>
        <Toggle pressed={includeFlagged} onPressedChange={setIncludeFlagged} aria-label="Include flagged responses">
          {includeFlagged ? "Including flagged" : "Include flagged"} ({flaggedCount})
        </Toggle>
        <Button variant="outline" onClick={toggleProjector}>
          {projector ? "Exit projector" : "Projector mode"}
        </Button>
        <a href={`/host/${session.code}/export`} className={buttonVariants({ variant: "outline" })} download>
          Export CSV
        </a>
        {status === "open" ? (
          <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <DialogTrigger render={<Button variant="destructive" />}>Close table</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Close the table?</DialogTitle>
                <DialogDescription className="text-ivory/85">
                  No new answers will be accepted and n is frozen at {board.total} players. This cannot be undone here.
                </DialogDescription>
              </DialogHeader>
              {closeError ? (
                <p role="alert" className="text-neon-red-text text-sm">
                  {closeError}
                </p>
              ) : null}
              <DialogFooter>
                <Button variant="destructive" onClick={confirmClose} disabled={closing}>
                  {closing ? "Closing…" : "Close table"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>

      {/* The two tables */}
      <div className="grid gap-6 xl:grid-cols-2">
        <MeanPanel board={board} size={size} mu0={session.mu0} conf={session.conf} />
        <PropPanel board={board} size={size} p0={session.p0} conf={session.conf} />
      </div>
    </div>
  );
}
