"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Brass-track slider (native range: keyboard and screen readers for free). */
export function LabSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-w-48 flex-1 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">
          {label}
        </label>
        <span className="font-mono text-xl text-ivory">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-gold"
      />
    </div>
  );
}

/** A row of brass buttons, one pressed. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: ReactNode; disabled?: boolean; title?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={label}>
      <span aria-hidden className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-full border px-4 py-1.5 font-mono text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft disabled:cursor-not-allowed disabled:opacity-40",
              o.value === value
                ? "border-gold bg-gold text-night shadow-[0_0_14px_rgb(212_175_55/0.35)]"
                : "border-gold/50 bg-black/40 text-ivory hover:border-gold",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Thin gold progress rail for a run streaming from the worker. */
export function RunProgress({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-1.5 w-full overflow-hidden rounded-full bg-gold/15"
    >
      <div className="h-full rounded-full bg-gold transition-[width] duration-150" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Plain-language explanation under every result. */
export function Explain({ children }: { children: ReactNode }) {
  return <div className="max-w-4xl space-y-2 text-lg leading-relaxed text-ivory">{children}</div>;
}

/** "1,234" */
export const count = (x: number) => x.toLocaleString("en-US");
