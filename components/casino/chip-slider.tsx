"use client";

import { useId, useRef } from "react";
import { cn } from "@/lib/utils";

/** Keys that change a range input's value (Tab etc. must not count as setting it). */
const VALUE_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

interface ChipSliderProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  className?: string;
  /**
   * Not set yet on this hand: shows "—%" with no thumb or fill, so no default value anchors the
   * player. Any press or key on the track counts as setting it (so 50 can be chosen on purpose).
   */
  untouched?: boolean;
  onInteract?: () => void;
}

/**
 * Win-chance input (0–100%). A native range input for keyboard + screen readers,
 * styled as a chip on a gold track. Vibrates briefly every 5% on supporting phones.
 */
export function ChipSlider({
  value,
  onChange,
  label = "Your chance of winning",
  className,
  untouched = false,
  onInteract,
}: ChipSliderProps) {
  const id = useId();
  const lastBucket = useRef(Math.floor(value / 5));

  function handle(v: number) {
    const bucket = Math.floor(v / 5);
    if (bucket !== lastBucket.current) {
      lastBucket.current = bucket;
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(5);
    }
    onChange(v);
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 flex items-end justify-between gap-4">
        <label htmlFor={id} className="font-display text-sm tracking-[0.08em] text-gold-soft uppercase">
          {label}
        </label>
        <output
          htmlFor={id}
          className="font-mono tabular text-5xl leading-none font-bold text-ivory [@media(max-height:720px)]:text-4xl"
          aria-live="off"
        >
          {untouched ? <span className="text-smoke">—</span> : value}
          <span className="text-gold text-3xl">%</span>
        </output>
      </div>
      <div className="relative h-14">
        {/* track */}
        <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-black/60 ring-1 ring-gold/60" />
        <div
          className="absolute top-1/2 left-0 h-2.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-gold/70 to-gold-soft"
          style={{ width: untouched ? 0 : `${value}%` }}
        />
        {/* ticks every 10% */}
        <div aria-hidden className="absolute inset-x-0 top-[calc(50%+10px)] flex justify-between px-px">
          {Array.from({ length: 11 }, (_, i) => (
            <span key={i} className="h-1.5 w-px bg-gold/50" />
          ))}
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => handle(Number(e.target.value))}
          onPointerDown={onInteract}
          onKeyDown={(e) => {
            if (VALUE_KEYS.has(e.key)) onInteract?.();
          }}
          aria-valuetext={untouched ? "not set yet" : `${value} percent`}
          className={cn(
            untouched && "[&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:opacity-0",
            "absolute inset-0 w-full cursor-pointer appearance-none bg-transparent",
            "[&::-webkit-slider-thumb]:size-11 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-dashed [&::-webkit-slider-thumb]:border-ivory",
            "[&::-webkit-slider-thumb]:bg-chip-red [&::-webkit-slider-thumb]:shadow-[0_0_0_2px_var(--chip-red),0_3px_8px_rgb(0_0_0/0.6)]",
            "[&::-moz-range-thumb]:size-11 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[5px] [&::-moz-range-thumb]:border-dashed",
            "[&::-moz-range-thumb]:border-ivory [&::-moz-range-thumb]:bg-chip-red",
            "focus-visible:outline-none focus-visible:[&::-webkit-slider-thumb]:shadow-[0_0_0_3px_var(--gold-soft),0_0_16px_var(--gold)]",
            "focus-visible:[&::-moz-range-thumb]:shadow-[0_0_0_3px_var(--gold-soft)]",
          )}
        />
      </div>
      <div aria-hidden className="text-smoke mt-1 flex justify-between font-mono text-xs">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
  );
}
