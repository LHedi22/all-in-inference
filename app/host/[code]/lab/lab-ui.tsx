"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Projector mode for the whole lab: bigger text everywhere (§8: ≥ 24 px from the back of a room). */
export const LabBig = createContext(false);
export const useBig = () => useContext(LabBig);
/** SVG text scale in projector mode (charts are ~1,000 px wide on a 1920 projector → labels ≥ 24 px). */
export const useSvgScale = () => (useBig() ? 1.6 : 1);

const groupLabel = (big: boolean) =>
  cn("font-display tracking-[0.12em] text-gold-soft uppercase", big ? "text-xl" : "text-sm");

/** Brass-track slider (native range: keyboard and screen readers for free, styled as a chip on brass). */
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
  const big = useBig();
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="flex min-w-48 flex-1 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={groupLabel(big)}>
          {label}
        </label>
        <span className={cn("font-mono text-ivory", big ? "text-3xl" : "text-xl")}>{display}</span>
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
        className="brass-range w-full"
        style={{ "--fill": fill } as CSSProperties}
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
  hint,
}: {
  label: string;
  options: { value: T; label: ReactNode; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
  /** Visible note under the buttons (e.g. why one is unavailable). */
  hint?: string;
}) {
  const big = useBig();
  const hintId = useId();
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={label} aria-describedby={hint ? hintId : undefined}>
      <span aria-hidden className={groupLabel(big)}>
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-full border font-mono transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft disabled:cursor-not-allowed disabled:opacity-40",
              big ? "px-5 py-2 text-2xl" : "px-4 py-1.5 text-base",
              o.value === value ? "gold-glow border-gold bg-gold text-night" : "border-gold/50 bg-black/40 text-ivory hover:border-gold",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      {hint ? (
        <p id={hintId} className={cn("text-smoke", big ? "text-lg" : "text-sm")}>
          {hint}
        </p>
      ) : null}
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
      <div className="h-full rounded-full bg-gold transition-[width] duration-150 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Plain-language explanation under every result. */
export function Explain({ children, dim = false }: { children: ReactNode; dim?: boolean }) {
  const big = useBig();
  return (
    <div
      className={cn(
        "max-w-4xl space-y-2 leading-relaxed text-ivory transition-opacity motion-reduce:transition-none",
        big ? "text-2xl" : "text-lg",
        dim && "opacity-60",
      )}
    >
      {children}
    </div>
  );
}

/** Announces a finished run to screen readers (the visible text updates silently). */
export function LiveResult({ text }: { text: string }) {
  return (
    <p className="sr-only" aria-live="polite">
      {text}
    </p>
  );
}

/**
 * Charts keep a readable minimum width on phones and scroll inside their own box instead of
 * shrinking; from `sm` up they simply fit. Only while it actually scrolls is the box a named,
 * focusable region, so keyboard users can scroll it and desktop has no empty tab stop.
 */
export function ChartScroll({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      role={scrolls ? "region" : undefined}
      aria-label={scrolls ? `${label} (scrolls sideways)` : undefined}
      tabIndex={scrolls ? 0 : undefined}
      className="w-full overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
    >
      <div className="min-w-[560px] sm:min-w-0">{children}</div>
    </div>
  );
}

export function useLegendClass() {
  return cn("text-smoke", useBig() ? "text-xl" : "text-sm");
}

/** "1,234" */
export const count = (x: number) => x.toLocaleString("en-US");
