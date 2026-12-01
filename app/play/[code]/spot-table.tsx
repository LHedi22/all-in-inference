"use client";

import { AllInBadge, ChipStack, FeltTable, PlayingCard } from "@/components/casino";
import { formatPct } from "@/lib/stats/format";
import { potOdds } from "@/lib/poker/odds";

export interface SpotView {
  hero: [string, string];
  board: string[];
  pot: number;
  toCall: number;
}

/** One spot on the felt: opponent all-in with random cards, board, pot, the player's cards. */
export function SpotTable({ spot, dealKey }: { spot: SpotView; dealKey: string }) {
  const boardDelay = (i: number) => 0.15 + i * 0.08;
  const heroDelay = (i: number) => 0.15 + spot.board.length * 0.08 + i * 0.1;
  return (
    <FeltTable
      compact
      opponent={
        <>
          <AllInBadge />
          <div role="group" className="flex gap-1" aria-label="Opponent's cards, face down">
            <PlayingCard key={`${dealKey}-o1`} size="sm" deal dealDelay={0} />
            <PlayingCard key={`${dealKey}-o2`} size="sm" deal dealDelay={0.06} />
          </div>
        </>
      }
      board={spot.board.map((c, i) => (
        <PlayingCard key={`${dealKey}-${c}`} card={c} deal dealDelay={boardDelay(i)} />
      ))}
      pot={
        <div className="flex items-center gap-2">
          <ChipStack count={Math.min(8, Math.max(2, Math.round(spot.pot / 25)))} color="black" size={26} />
          <span className="font-mono tabular rounded-full bg-black/55 px-3 py-1 text-sm text-ivory">
            Pot {spot.pot} pts
          </span>
        </div>
      }
      hero={spot.hero.map((c, i) => (
        <PlayingCard
          key={`${dealKey}-${c}`}
          card={c}
          size="md"
          deal
          dealDelay={heroDelay(i)}
          className="min-[380px]:h-24 min-[380px]:w-[4.25rem] min-[380px]:text-xl"
        />
      ))}
    />
  );
}

/** Duration of the deal above, so the hand clock starts when the last card lands. */
export function dealDurationMs(boardLength: number): number {
  return Math.round((0.15 + boardLength * 0.08 + 0.1 + 0.3) * 1000);
}

/** Rules reminder shown on every spot (IDEA.md: the opponent's cards are random; ties count ½). */
export function SpotRules() {
  return (
    <p className="text-smoke text-center text-sm leading-snug">
      Opponent is all-in with <span className="text-ivory">two random cards</span>. A tie counts as
      half a win.
    </p>
  );
}

export function potOddsHint(pot: number, toCall: number): string {
  return `Pot odds ${formatPct(potOdds(pot, toCall))} · call ${toCall} into a ${pot + toCall} pot`;
}
