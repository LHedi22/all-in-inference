"use client";

import { cn } from "@/lib/utils";

interface ActionButtonsProps {
  onCall: () => void;
  onFold: () => void;
  disabled?: boolean;
  /** e.g. "Pot odds 33.3% · call 50 pts to win 100 pts" (pot odds = call ÷ (pot + call)). */
  hint?: string;
  className?: string;
}

const base =
  "font-display h-16 flex-1 rounded-xl text-xl font-bold tracking-[0.15em] uppercase transition-[transform,box-shadow] active:translate-y-0.5 disabled:pointer-events-none disabled:opacity-60 disabled:saturate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft";

/** CALL (gold, filled) and FOLD (velvet, outlined). Large and thumb-friendly. */
export function ActionButtons({ onCall, onFold, disabled, hint, className }: ActionButtonsProps) {
  return (
    <div className={cn("w-full", className)}>
      {hint ? <p className="text-smoke mb-2 text-center font-mono text-sm min-[380px]:text-base">{hint}</p> : null}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onFold}
          disabled={disabled}
          className={cn(
            base,
            "border-2 border-gold/70 bg-velvet text-ivory shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_4px_0_#2c060c] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_4px_0_#2c060c,0_0_18px_rgb(212_175_55/0.25)]",
          )}
        >
          Fold
        </button>
        <button
          type="button"
          onClick={onCall}
          disabled={disabled}
          className={cn(
            base,
            "bg-[linear-gradient(180deg,var(--gold-soft),var(--gold)_55%,#a8862a)] text-night shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_4px_0_#7a611c] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_4px_0_#7a611c,0_0_22px_rgb(212_175_55/0.45)]",
          )}
        >
          Call
        </button>
      </div>
    </div>
  );
}
