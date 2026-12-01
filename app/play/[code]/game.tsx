"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useReducer } from "react";
import { submitResponse } from "@/app/actions/submit-response";
import { ActionButtons, ChipSlider, DecoPanel, HandProgress, RouletteLoader } from "@/components/casino";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { detectDeviceType, getOrCreateDeviceId, loadPlayed, savePlayed } from "@/lib/game/device";
import { initialPlayState, playReducer } from "@/lib/game/play-state";
import type { PublicSpot } from "@/lib/game/public-spots";
import type { SubmitResponse } from "@/lib/game/submit";
import { ResultCard } from "./result-card";
import { SeatScreen, TutorialScreen } from "./seat";
import { SpotRules, SpotTable, dealDurationMs, potOddsHint } from "./spot-table";

interface GameProps {
  code: string;
  title: string;
  spots: PublicSpot[];
  /** Practice table: results are not remembered on this device. */
  practice?: boolean;
}

/** Minimum "the dealer is counting" pause before the reveal, for drama (skipped with reduced motion). */
const REVEAL_PAUSE_MS = 1400;

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function Game({ code, title, spots, practice }: GameProps) {
  const [state, dispatch] = useReducer(playReducer, spots.length, initialPlayState);
  const reduce = useReducedMotion();
  const phase = state.phase;

  // Already played on this device? Show the saved result instead of a new seat.
  useEffect(() => {
    if (practice) return;
    const store = safeLocalStorage();
    const saved = store && loadPlayed(store, code);
    if (saved) dispatch({ type: "restore", result: saved });
  }, [code, practice]);

  // Start the hand clock once the deal animation has finished.
  const handIndex = phase.name === "hand" ? phase.index : -1;
  useEffect(() => {
    if (handIndex < 0) return;
    const wait = reduce ? 0 : dealDurationMs(spots[handIndex].board.length);
    const t = setTimeout(() => dispatch({ type: "handShown", index: handIndex, now: performance.now() }), wait);
    return () => clearTimeout(t);
  }, [handIndex, reduce, spots]);

  // Submit when the last hand is played (and again on retry).
  const submitting = phase.name === "submitting";
  useEffect(() => {
    if (!submitting) return;
    let cancelled = false;
    const store = safeLocalStorage();
    const input = {
      code,
      deviceId: store ? getOrCreateDeviceId(store) : crypto.randomUUID(),
      playedBefore: state.playedBefore ?? false,
      deviceType: detectDeviceType(typeof window !== "undefined" ? window.matchMedia?.bind(window) : undefined),
      answers: state.answers,
    };
    const pause = new Promise((r) => setTimeout(r, reduce ? 0 : REVEAL_PAUSE_MS));
    Promise.all([
      submitResponse(input).catch(
        (): SubmitResponse => ({
          ok: false,
          error: "server_error",
          message: "We couldn't reach the table. Check your connection and try again.",
        }),
      ),
      pause,
    ]).then(([response]) => {
      if (cancelled) return;
      if (response.ok && store && !practice) savePlayed(store, code, response.result);
      if (!response.ok && response.error === "already_played" && store) {
        const saved = loadPlayed(store, code);
        if (saved) return dispatch({ type: "restore", result: saved });
      }
      dispatch({ type: "resolved", response });
    });
    return () => {
      cancelled = true;
    };
    // answers/playedBefore are fixed once submitting starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitting]);

  if (phase.name === "seat") {
    return (
      <SeatScreen
        title={title}
        onSeat={(playedBefore) => dispatch({ type: "seat", playedBefore, now: performance.now() })}
      />
    );
  }

  if (phase.name === "tutorial") {
    return (
      <TutorialScreen
        estimate={state.estimate}
        revealed={phase.revealed}
        onEstimate={(value) => dispatch({ type: "setEstimate", value })}
        onAct={(decision) => dispatch({ type: "tutorialAct", decision })}
        onDone={() => dispatch({ type: "tutorialDone", now: performance.now() })}
      />
    );
  }

  if (phase.name === "hand") {
    const spot = spots[phase.index];
    const act = (decision: "call" | "fold") => dispatch({ type: "act", decision, now: performance.now() });
    // The previous hand leaves the table according to what the player did with it.
    const lastDecision = state.answers.at(-1)?.decision ?? "call";
    return (
      <div className="flex w-full flex-col items-center gap-3">
        <header className="flex w-full items-center justify-between gap-2">
          <h1 className="font-display text-lg tracking-[0.12em] text-gold uppercase">
            Hand {phase.index + 1} <span className="text-smoke">of {spots.length}</span>
          </h1>
          <HandProgress current={phase.index} total={spots.length} />
        </header>
        <AnimatePresence mode="wait">
          <motion.div
            key={phase.index}
            className="w-full"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0 } }
                : lastDecision === "call"
                  ? { opacity: 0, y: -40, scale: 0.97, transition: { duration: 0.25 } }
                  : { opacity: 0, y: 40, rotate: 2, transition: { duration: 0.25 } }
            }
          >
            <SpotTable spot={spot} dealKey={`hand-${phase.index}`} />
          </motion.div>
        </AnimatePresence>
        <SpotRules />
        <ChipSlider
          key={`slider-${phase.index}`}
          value={state.estimate}
          onChange={(value) => dispatch({ type: "setEstimate", value })}
        />
        <ActionButtons hint={potOddsHint(spot.pot, spot.toCall)} onCall={() => act("call")} onFold={() => act("fold")} />
      </div>
    );
  }

  if (phase.name === "submitting") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4" aria-live="polite">
        <RouletteLoader label="The dealer is counting…" />
        <p className="text-smoke text-sm">Revealing the true odds</p>
      </div>
    );
  }

  if (phase.name === "result") {
    return <ResultCard result={phase.result} spots={spots} tableTitle={title} already={phase.already} />;
  }

  // error
  const retryable = phase.error === "server_error" || phase.error === "rate_limited";
  return (
    <DecoPanel title={retryable ? "Misdeal" : "Table message"} className="w-full max-w-md">
      <div className="flex flex-col items-center gap-4 text-center">
        <p role="alert" className="text-ivory">
          {phase.message}
        </p>
        {retryable ? (
          <>
            <p className="text-smoke text-sm">Your answers are kept on this phone — nothing is lost.</p>
            <Button size="lg" className="w-full" onClick={() => dispatch({ type: "retry" })}>
              Try again
            </Button>
          </>
        ) : (
          <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
            Back to the lobby
          </Link>
        )}
      </div>
    </DecoPanel>
  );
}
