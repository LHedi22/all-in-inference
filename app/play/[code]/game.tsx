"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useReducer, useRef } from "react";
import { submitResponse } from "@/app/actions/submit-response";
import {
  ActionButtons,
  ChipSlider,
  primeAudio,
  SoundToggle,
  useSfx,
  useSoundEnabled,
  DecoPanel,
  HandProgress,
  RouletteLoader,
  cardLabel,
} from "@/components/casino";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { detectDeviceType, getOrCreateDeviceId, loadPlayed, savePlayed } from "@/lib/game/device";
import { canAct, initialPlayState, playReducer } from "@/lib/game/play-state";
import type { PublicSpot } from "@/lib/game/public-spots";
import type { SubmitResponse } from "@/lib/game/submit";
import { signedPP } from "./result-format";
import { ResultCard } from "./result-card";
import { SeatScreen, TutorialScreen } from "./seat";
import { TUTORIAL_SPOT } from "@/lib/game/tutorial";
import { formatPct } from "@/lib/stats/format";
import {
  ActionDock,
  HAND_EXIT_MS,
  SpotRules,
  SpotTable,
  dealDurationMs,
  potOddsHint,
} from "./spot-table";

interface GameProps {
  code: string;
  title: string;
  spots: PublicSpot[];
  /** Practice table: results are not remembered on this device. */
  practice?: boolean;
}

/** Minimum "the dealer is counting" pause before the reveal, for drama (skipped with reduced motion). */
const REVEAL_PAUSE_MS = 1400;

const cards = (cs: readonly string[]) => cs.map(cardLabel).join(", ");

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
  const sfx = useSfx();
  const [soundOn] = useSoundEnabled();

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
    const wait = reduce ? 0 : dealDurationMs(spots[handIndex].board.length, handIndex);
    // a soft flick as each face-up card lands (one when motion is reduced)
    const exit = handIndex > 0 && !reduce ? HAND_EXIT_MS : 0;
    const faceUp = reduce ? 1 : spots[handIndex].board.length + 2;
    for (let i = 0; i < faceUp; i++) sfx("flick", { volume: 0.35, delayMs: exit + 150 + i * 85 });
    const t = setTimeout(
      () => dispatch({ type: "handShown", index: handIndex, now: performance.now() }),
      wait,
    );
    return () => clearTimeout(t);
  }, [handIndex, reduce, spots, sfx]);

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
      deviceType: detectDeviceType(
        typeof window !== "undefined" ? window.matchMedia?.bind(window) : undefined,
      ),
      answers: state.answers,
    };
    const pause = new Promise((r) => setTimeout(r, reduce ? 0 : REVEAL_PAUSE_MS));
    Promise.all([
      submitResponse(input).catch((): SubmitResponse => ({
        ok: false,
        error: "server_error",
        message: "We couldn't reach the table. Check your connection and try again.",
      })),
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

  const rootRef = useRef<HTMLDivElement>(null);
  const dealt = phase.name === "hand" && phase.dealt;
  const tutorialRevealed = phase.name === "tutorial" && phase.revealed !== null;
  // Move focus on each phase change so keyboard and screen-reader users follow the game.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const heading = root.querySelector<HTMLElement>("#phase-heading");
    if (phase.name === "hand" && handIndex > 0) {
      if (dealt)
        root.querySelector<HTMLElement>('input[type="range"]')?.focus({ preventScroll: true });
      else heading?.focus({ preventScroll: true }); // don't leave focus on CALL while the next hand deals
    } else if (phase.name !== "result" && !tutorialRevealed) {
      heading?.focus({ preventScroll: true });
    }
  }, [phase.name, handIndex, dealt, tutorialRevealed]);

  // Each new screen (and each new hand) starts at the top, not where the last one was scrolled to.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase.name, handIndex]);

  const announcement = (() => {
    switch (phase.name) {
      case "tutorial":
        return phase.revealed
          ? `You guessed ${phase.revealed.estimate}%. The true chance is ${formatPct(TUTORIAL_SPOT.trueEquity)}.`
          : "Practice hand, not counted.";
      case "hand": {
        if (!phase.dealt) return "";
        const sp = spots[phase.index];
        return `Hand ${phase.index + 1} of ${spots.length}. Your cards: ${cards(sp.hero)}. Board: ${cards(sp.board)}. Pot ${sp.pot} points, ${sp.toCall} to call.`;
      }
      case "submitting":
        return "The dealer is counting.";
      case "result":
        return `Your profile: ${phase.result.profile.title}. Average error ${signedPP(phase.result.meanError)}.`;
      default:
        return "";
    }
  })();

  return (
    <div ref={rootRef} className="flex w-full flex-col items-center">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      {renderPhase()}
    </div>
  );

  function renderPhase() {
    if (phase.name === "seat") {
      return (
        <SeatScreen
          title={title}
          onSeat={(playedBefore) => {
            if (soundOn) primeAudio(); // a tap: unlocks iOS audio when sound was remembered as on
            dispatch({ type: "seat", playedBefore, now: performance.now() });
          }}
        />
      );
    }

    if (phase.name === "tutorial") {
      return (
        <TutorialScreen
          estimate={state.estimate}
          revealed={phase.revealed}
          touched={state.touched}
          canAct={canAct(state)}
          onEstimate={(value) => dispatch({ type: "setEstimate", value })}
          onAct={(decision) => dispatch({ type: "tutorialAct", decision })}
          onDone={() => dispatch({ type: "tutorialDone", now: performance.now() })}
        />
      );
    }

    if (phase.name === "hand") {
      const spot = spots[phase.index];
      const act = (decision: "call" | "fold") => {
        if (canAct(state)) sfx("clack", { volume: decision === "call" ? 0.5 : 0.3 });
        dispatch({ type: "act", decision, now: performance.now() });
      };
      // The previous hand leaves the table according to what the player did with it.
      const lastDecision = state.answers.at(-1)?.decision ?? "call";
      return (
        <div className="flex w-full flex-col items-center gap-3">
          <header className="flex w-full items-center justify-between gap-2">
            <h1
              id="phase-heading"
              tabIndex={-1}
              className="font-display text-base whitespace-nowrap tracking-[0.1em] text-gold uppercase outline-none min-[380px]:text-lg"
            >
              Hand {phase.index + 1} <span className="text-smoke">of {spots.length}</span>
            </h1>
            <HandProgress current={phase.index} total={spots.length} />
          </header>
          {/* `custom` reaches the exiting child, so it leaves according to the decision just made. */}
          <AnimatePresence mode="wait" custom={lastDecision}>
            <motion.div
              key={phase.index}
              className="w-full"
              custom={lastDecision}
              variants={{
                exit: (d: "call" | "fold") =>
                  reduce
                    ? { opacity: 0, transition: { duration: 0 } }
                    : d === "call"
                      ? {
                          opacity: 0,
                          y: -40,
                          scale: 0.97,
                          transition: { duration: HAND_EXIT_MS / 1000 },
                        }
                      : {
                          opacity: 0,
                          y: 40,
                          rotate: 2,
                          transition: { duration: HAND_EXIT_MS / 1000 },
                        },
              }}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit="exit"
            >
              <SpotTable spot={spot} dealKey={`hand-${phase.index}`} />
            </motion.div>
          </AnimatePresence>
          <div className="flex w-full items-center justify-center gap-3">
            <SpotRules />
            <SoundToggle className="shrink-0" />
          </div>
          <ActionDock>
            <ChipSlider
              key={`slider-${phase.index}`}
              value={state.estimate}
              untouched={!state.touched}
              onInteract={() => dispatch({ type: "setEstimate", value: state.estimate })}
              onChange={(value) => dispatch({ type: "setEstimate", value })}
            />
            <ActionButtons
              key={`actions-${phase.index}`}
              hint={
                state.touched
                  ? potOddsHint(spot.pot, spot.toCall)
                  : "Set your chance of winning first"
              }
              disabled={!canAct(state)}
              onCall={() => act("call")}
              onFold={() => act("fold")}
            />
          </ActionDock>
        </div>
      );
    }

    if (phase.name === "submitting") {
      return (
        <div className="flex min-h-[60vh] w-full flex-col items-center justify-center">
          <DecoPanel title="Hands in" className="w-full max-w-md">
            <div className="flex flex-col items-center gap-4">
              <h1 id="phase-heading" tabIndex={-1} className="sr-only">
                The dealer is counting
              </h1>
              <RouletteLoader label="The dealer is counting…" />
              <p className="text-smoke text-base">Revealing the true odds</p>
            </div>
          </DecoPanel>
        </div>
      );
    }

    if (phase.name === "result") {
      return (
        <ResultCard
          result={phase.result}
          spots={spots}
          tableTitle={title}
          already={phase.already}
        />
      );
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
              <p className="text-smoke text-sm">
                Your answers are kept on this phone — nothing is lost.
              </p>
              <Button size="lg" className="w-full" onClick={() => dispatch({ type: "retry" })}>
                Try again
              </Button>
            </>
          ) : (
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
            >
              Back to the lobby
            </Link>
          )}
        </div>
      </DecoPanel>
    );
  }
}
