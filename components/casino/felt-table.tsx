import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FeltTableProps {
  /** Top area: opponent seat (e.g. ALL-IN badge + face-down cards). */
  opponent?: ReactNode;
  /** Middle: community cards. */
  board?: ReactNode;
  /** Middle, under the board: pot chips and amount. */
  pot?: ReactNode;
  /** Bottom: the player's cards. */
  hero?: ReactNode;
  className?: string;
  children?: ReactNode;
  /** Shorter felt for the player's phone screen, so the controls stay above the fold. */
  compact?: boolean;
}

/**
 * Oval felt with a thick mahogany rail and a thin gold inlay.
 * Portrait-friendly on phones (tall oval), wide oval from `sm` up.
 */
export function FeltTable({ opponent, board, pot, hero, className, children, compact }: FeltTableProps) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-3xl rounded-[48%/40%] bg-mahogany p-3 shadow-[0_18px_50px_rgb(0_0_0/0.7),inset_0_2px_0_rgb(255_255_255/0.08)] sm:rounded-[50%] sm:p-4",
        "bg-[linear-gradient(180deg,#5a3020,var(--mahogany)_45%,#24120b)]",
        className,
      )}
    >
      <div className="rounded-[46%/38%] p-[3px] ring-1 ring-gold/80 sm:rounded-[50%]">
        <div
          className={cn(
            "felt relative flex flex-col items-center justify-between rounded-[46%/38%] shadow-[inset_0_0_60px_rgb(0_0_0/0.55)] sm:rounded-[50%]",
            compact
              ? "min-h-0 gap-2.5 px-4 py-5 sm:px-12 sm:py-7 [@media(max-height:720px)]:gap-1.5 [@media(max-height:720px)]:py-3"
              : "min-h-[26rem] gap-4 px-4 py-8 sm:min-h-[22rem] sm:px-16 sm:py-10",
          )}
        >
          <div className="flex min-h-12 flex-col items-center gap-2">{opponent}</div>
          <div className="flex flex-col items-center gap-3">
            <div className="flex gap-1.5 sm:gap-2">{board}</div>
            {pot}
          </div>
          <div className="flex min-h-12 gap-2">{hero}</div>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Pulsing "ALL-IN" badge for the opponent seat. */
export function AllInBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "animate-pulse-glow font-display rounded-full border-2 border-dashed border-ivory/80 bg-chip-red px-4 py-1 text-sm font-bold tracking-[0.15em] text-ivory",
        className,
      )}
    >
      ALL-IN
    </span>
  );
}
