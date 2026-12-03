"use client";

import { motion } from "framer-motion";
import { ActionButtons, Chip, ChipSlider, DecoPanel, NeonMarquee, SoundToggle, useSoundEnabled } from "@/components/casino";
import { Button } from "@/components/ui/button";
import { TUTORIAL_SPOT } from "@/lib/game/tutorial";
import type { Action } from "@/lib/poker/odds";
import { formatPct } from "@/lib/stats/format";
import { ActionDock, SpotRules, SpotTable, potOddsHint } from "./spot-table";

/** "Have you played poker before?" — two big chips to tap. */
export function SeatScreen({
  title,
  onSeat,
}: {
  title: string;
  onSeat: (playedBefore: boolean) => void;
}) {
  const [soundOn] = useSoundEnabled();
  return (
    <div className="flex w-full flex-col items-center gap-8">
      <NeonMarquee as="h1" text="TAKE A SEAT" size="md" subtitle={title} />
      <div className="-mt-4 flex items-center gap-3 text-smoke">
        <SoundToggle />
        <span aria-hidden>{soundOn ? "Sound effects on" : "Sound effects off"}</span>
      </div>
      <DecoPanel title="One question first" className="w-full max-w-md">
        <fieldset className="flex flex-col items-center gap-6">
          <legend className="mb-6 text-center text-lg text-ivory">
            Have you played poker before?
          </legend>
          <div className="flex gap-8">
            {[
              { v: true, label: "Yes", color: "red" as const },
              { v: false, label: "No", color: "blue" as const },
            ].map(({ v, label, color }) => (
              <button
                key={label}
                type="button"
                onClick={() => onSeat(v)}
                className="group flex flex-col items-center gap-2 rounded-full p-1 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-soft"
              >
                <Chip
                  color={color}
                  size={96}
                  className="transition-[filter] group-hover:drop-shadow-[0_0_14px_rgb(212_175_55/0.5)]"
                />
                <span className="font-display text-xl tracking-[0.12em] text-gold-soft uppercase">
                  {label}
                </span>
              </button>
            ))}
          </div>
          <p className="text-smoke text-center text-sm">
            Five hands, about a minute. Points only — no real money.
          </p>
        </fieldset>
      </DecoPanel>
    </div>
  );
}

interface TutorialProps {
  estimate: number;
  touched: boolean;
  canAct: boolean;
  revealed: { estimate: number; decision: Action } | null;
  onEstimate: (v: number) => void;
  onAct: (d: Action) => void;
  onDone: () => void;
}

/** Practice hand: same controls as the real ones, then the true odds are revealed. Not stored. */
export function TutorialScreen({
  estimate,
  touched,
  canAct,
  revealed,
  onEstimate,
  onAct,
  onDone,
}: TutorialProps) {
  const t = TUTORIAL_SPOT;
  const truePct = formatPct(t.trueEquity);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <header className="flex w-full items-center justify-between gap-3">
        <h1
          id="phase-heading"
          tabIndex={-1}
          className="font-display text-lg tracking-[0.12em] text-gold uppercase outline-none"
        >
          Practice hand
        </h1>
        <span className="rounded-full border border-gold/50 px-3 py-1 text-xs text-smoke">
          Not counted
        </span>
      </header>
      <SpotTable spot={t} dealKey="tutorial" />
      <SpotRules />
      {revealed ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex w-full flex-col items-center gap-4"
        >
          <div
            role="status"
            className="w-full rounded-xl border border-gold/50 bg-black/50 p-4 text-center"
          >
            <p className="text-ivory">
              You guessed <span className="font-mono text-gold-soft">{revealed.estimate}%</span>.
              The true chance is <span className="font-mono text-gold-soft">{truePct}</span>.
            </p>
            <p className="text-smoke mt-2 text-sm">
              In the real hands, the true odds are revealed only at the end.
            </p>
          </div>
          <Button size="lg" className="w-full" onClick={onDone} autoFocus>
            Deal me in
          </Button>
        </motion.div>
      ) : (
        <>
          <ActionDock>
            <ChipSlider
              value={estimate}
              untouched={!touched}
              onInteract={() => onEstimate(estimate)}
              onChange={onEstimate}
            />
            <ActionButtons
              hint={touched ? potOddsHint(t.pot, t.toCall) : "Set your chance of winning first"}
              disabled={!canAct}
              onCall={() => onAct("call")}
              onFold={() => onAct("fold")}
            />
          </ActionDock>
          <Button variant="link" onClick={onDone}>
            Skip practice
          </Button>
        </>
      )}
    </div>
  );
}
