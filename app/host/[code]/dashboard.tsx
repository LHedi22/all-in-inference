"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { closeSession } from "@/app/actions/host";
import { NeonMarquee, ScoreTile } from "@/components/casino";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Toggle } from "@/components/ui/toggle";
import { computeBoard, upsertRow, type BoardRow } from "@/lib/game/board";
import { OFFLINE_SESSION } from "@/lib/game/offline-session";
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
type Source = "live" | "rehearsal";

const LIVE_LABEL: Record<Live, string> = {
  connecting: "Connecting…",
  live: "Live",
  offline: "Reconnecting…",
  demo: "Rehearsal data",
  closed: "Table closed — n frozen",
};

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
  // Wi-Fi safety net: the bundled offline rehearsal class can replace the live table at any time.
  const [source, setSource] = useState<Source>("live");
  const rehearsal = source === "rehearsal";
  const rootRef = useRef<HTMLDivElement>(null);
  const keepOpenRef = useRef<HTMLButtonElement>(null);

  // Live updates: Supabase Realtime (RLS: the signed-in host only receives their own session's rows).
  useEffect(() => {
    if (demo) return;
    const supabase = createSupabaseBrowserClient();
    // Realtime doesn't replay what was missed while offline: after every reconnect, reload the rows.
    let subscribedBefore = false;
    const resync = async () => {
      const { data, error } = await supabase
        .from("responses")
        .select("id, mean_error, key_decision_correct, flagged, played_before, device_type, created_at")
        .eq("session_id", session.id);
      if (error || !data) return false;
      setRows((rs) => data.reduce((acc, r) => upsertRow(acc, toRow(r)), rs));
      return true;
    };
    const onOnline = () => {
      void resync().then((ok) => ok && setLive((l) => (l === "closed" ? l : "live")));
    };
    const onOffline = () => setLive((l) => (l === "closed" ? l : "offline"));
    // the browser knows at once; Realtime only notices after a heartbeat timeout
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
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
        if (s === "SUBSCRIBED") {
          setLive((l) => (l === "closed" ? l : "live"));
          if (subscribedBefore) void resync();
          subscribedBefore = true;
        }
        else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") setLive((l) => (l === "closed" ? l : "offline"));
      });
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      void supabase.removeChannel(channel);
    };
  }, [demo, session.id]);

  // Rehearsal: a new fixture player every 2.5 s, up to 60.
  useEffect(() => {
    if (!demo || status === "closed") return;
    const all = OFFLINE_SESSION.rows;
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

  const params = rehearsal ? OFFLINE_SESSION.session : session;
  const shownRows = rehearsal ? OFFLINE_SESSION.rows : rows;
  const board = useMemo(
    () => computeBoard(shownRows, { mu0: params.mu0, p0: params.p0, alpha: params.alpha, conf: params.conf }, includeFlagged),
    [shownRows, params.mu0, params.p0, params.alpha, params.conf, includeFlagged],
  );
  const size = projector ? "projector" : "md";
  const flaggedCount = shownRows.filter((r) => r.flagged).length;
  const countNote =
    board.excluded > 0
      ? `${board.excluded} flagged excluded · n = ${board.n}`
      : includeFlagged && flaggedCount > 0
        ? `incl. ${flaggedCount} flagged · n = ${board.n}`
        : `n = ${board.n}`;
  const lit = !rehearsal && (live === "live" || live === "demo");
  const statusLabel = rehearsal ? "Offline rehearsal data — not this table" : LIVE_LABEL[live];

  const controls = (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-3",
        // projector: out of the room's sight until the host points at or tabs to them
        projector && "opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100",
      )}
    >
      <Toggle pressed={includeFlagged} onPressedChange={setIncludeFlagged} aria-label="Include flagged responses">
        {includeFlagged ? "Including flagged" : "Include flagged"} ({flaggedCount})
      </Toggle>
      <Button variant="outline" onClick={toggleProjector}>
        {projector ? "Exit projector" : "Projector mode"}
      </Button>
      {!demo ? (
        <div role="group" aria-label="Data source" className="flex rounded-full border border-gold/50 p-0.5">
          {(["live", "rehearsal"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={source === s}
              onClick={() => setSource(s)}
              className={cn(
                "rounded-full px-4 py-1.5 font-display text-sm tracking-[0.1em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft",
                source === s ? "bg-gold text-night" : "text-ivory hover:text-gold-soft",
              )}
            >
              {s === "live" ? "Live table" : "Offline rehearsal"}
            </button>
          ))}
        </div>
      ) : null}
      {!rehearsal ? (
        <a href={`/host/${session.code}/export`} className={buttonVariants({ variant: "outline" })} download>
          Export CSV
        </a>
      ) : null}
      <Link href={`/host/${session.code}/lab`} className={buttonVariants({ variant: "outline" })}>
        The Back Room
      </Link>
      {status === "open" && !rehearsal ? (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger render={<Button variant="destructive" />}>Close table</DialogTrigger>
          <DialogContent initialFocus={keepOpenRef}>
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
              <DialogClose render={<Button ref={keepOpenRef} variant="outline" />}>Keep table open</DialogClose>
              <Button variant="destructive" onClick={confirmClose} disabled={closing}>
                {closing ? "Closing…" : "Close table"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        "bg-casino-floor flex w-full flex-col overflow-y-auto",
        projector ? "min-h-screen gap-5 px-8 py-5" : "mx-auto max-w-[1600px] gap-6 px-4 py-6",
      )}
    >
      {/* Header: title, QR, live counter — in projector mode one compact row with the controls */}
      <header
        className={cn("grid items-center gap-6", projector ? "grid-cols-[auto_1fr_auto]" : "lg:grid-cols-[1fr_auto]")}
      >
        <div className={cn("flex flex-col gap-3", projector ? "items-start" : "items-center lg:items-start")}>
          <NeonMarquee as="h1" text="PIT BOSS BOARD" size="md" subtitle={session.title} />
          <p
            role="status"
            className={cn(
              "flex items-center gap-2 font-display tracking-[0.12em] uppercase",
              projector ? "text-2xl" : "text-sm",
              lit ? "text-neon-teal" : rehearsal || live === "closed" ? "text-gold-soft" : "text-smoke",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "inline-block size-3 rounded-full",
                lit ? "animate-pulse-glow-teal bg-neon-teal" : rehearsal || live === "closed" ? "bg-gold" : "bg-smoke",
              )}
            />
            {statusLabel}
          </p>
        </div>
        {projector ? controls : null}
        <div className="flex flex-wrap items-center justify-center gap-5">
          <div
            className={cn(
              "flex items-center rounded-xl border-2 border-gold bg-black/60 p-4 shadow-[0_0_30px_rgb(212_175_55/0.25)]",
              projector ? "flex-row gap-5" : "flex-col-reverse gap-2",
            )}
          >
            {status === "open" ? (
              <div className="rounded-lg bg-ivory p-2">
                {/* Hex, not var(): SVG fill attributes can't read CSS variables. Same as --ivory / --night. */}
                <QRCodeSVG
                  value={joinUrl}
                  size={projector ? 200 : 168}
                  bgColor="#f5f0e1"
                  fgColor="#0a0a0f"
                  level="M"
                  title={`Join link ${joinUrl}`}
                />
              </div>
            ) : null}
            <div className="flex flex-col items-center gap-2">
              <p className={cn("font-display tracking-[0.2em] text-gold", projector ? "text-2xl" : "text-base")}>
                {status === "open" ? "SCAN TO PLAY" : "TABLE CLOSED"}
              </p>
              <p className={cn("font-mono tracking-[0.3em] text-ivory", projector ? "text-5xl" : "text-2xl")}>
                {session.code}
              </p>
              <p className={cn("font-mono text-smoke", projector ? "text-xl" : "text-xs")}>
                {joinUrl.replace(/^https?:\/\//, "")}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <ScoreTile label={rehearsal ? "rehearsal players" : "players"} value={String(board.total)} size={projector ? "projector" : "md"} />
            <p className={cn("text-smoke", projector ? "text-2xl" : "text-sm")}>{countNote}</p>
          </div>
        </div>
      </header>

      {projector ? null : controls}

      {live === "offline" && !rehearsal && !demo ? (
        <div
          role="alert"
          className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-4 rounded-xl border-2 border-neon-red/70 bg-black/70 px-5 py-3 text-center text-ivory"
        >
          <span className={projector ? "text-2xl" : "text-base"}>
            Lost the live connection. Answers already in are safe; the board catches up when the Wi-Fi is back.
          </span>
          <Button variant="outline" size={projector ? "lg" : "default"} onClick={() => setSource("rehearsal")}>
            Use offline rehearsal data
          </Button>
        </div>
      ) : null}

      {rehearsal ? (
        <p
          role="note"
          className={cn(
            "font-display mx-auto w-full max-w-5xl rounded-xl border-2 border-gold bg-velvet/80 px-6 py-3 text-center tracking-[0.12em] text-ivory uppercase shadow-[0_0_24px_rgb(212_175_55/0.25)]",
            projector ? "text-3xl" : "text-lg",
          )}
        >
          Rehearsal data — a practice class, not this room&apos;s answers
        </p>
      ) : null}

      {board.total === 0 ? (
        <p
          role="status"
          className={cn(
            "mx-auto rounded-xl border border-gold/50 bg-black/60 px-6 py-4 text-center text-ivory",
            projector ? "text-3xl" : "text-lg",
          )}
        >
          {status === "open"
            ? "Waiting for the first player. Scan the QR code: the tables fill in as answers arrive."
            : "This table closed with no answers."}
        </p>
      ) : null}

      {/* The two tables */}
      <div className="grid gap-6 xl:grid-cols-2">
        <MeanPanel board={board} size={size} mu0={params.mu0} conf={params.conf} />
        <PropPanel board={board} size={size} p0={params.p0} conf={params.conf} />
      </div>
    </div>
  );
}
