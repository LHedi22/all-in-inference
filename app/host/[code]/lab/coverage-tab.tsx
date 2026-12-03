"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useState } from "react";
import { DecoPanel, Scoreboard } from "@/components/casino";
import { Button } from "@/components/ui/button";
import type { Interval, Population } from "@/lib/sim";
import { formatLevel, formatPct, formatPP } from "@/lib/stats/format";
import type { CoverageSummary, RunProgress as Progress } from "@/workers/sim-api";
import { count, Explain, LabSlider, RunProgress, Segmented } from "./lab-ui";
import { progress, useSimWorker } from "./use-sim-worker";

const W = 760;
const ROW = 6;
const M = { left: 28, right: 20, top: 40, bottom: 46 };

/** A tick step giving about 4–8 ticks on each side of the centre. */
function niceStep(ext: number): number {
  for (const s of [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]) if (ext / s <= 4) return s;
  return 200;
}

function tickLabel(v: number): string {
  const r = Number(v.toFixed(1));
  return r > 0 ? `+${r}` : r < 0 ? `−${-r}` : "0";
}

/** 100 intervals stacked like chips on a rail: gold = captured the true mean, red ✗ = missed. */
function Ladder({ ladder, trueMean, animateKey }: { ladder: Interval[]; trueMean: number; animateKey: string }) {
  const reduce = useReducedMotion();
  const captionId = useId();
  const H = M.top + ladder.length * ROW + M.bottom;
  const ext = Math.max(1e-9, ...ladder.map((iv) => Math.max(trueMean - iv.lo, iv.hi - trueMean))) * 1.06;
  const x = (v: number) => M.left + ((v - (trueMean - ext)) / (2 * ext)) * (W - M.left - M.right);
  const axisY = M.top + ladder.length * ROW + 6;
  const step = niceStep(ext);
  const ticks: number[] = [];
  for (let k = -Math.floor(ext / step); k <= Math.floor(ext / step); k++) ticks.push(trueMean + k * step);
  const hits = ladder.filter((iv) => iv.hit).length;

  return (
    <figure aria-labelledby={captionId} className="w-full">
      <figcaption id={captionId} className="sr-only">
        The first {ladder.length} confidence intervals: {hits} captured the true mean and {ladder.length - hits} missed it.
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden>
        <rect x={M.left - 8} y={M.top - 8} width={W - M.left - M.right + 16} height={ladder.length * ROW + 12} rx={10} fill="rgb(0 0 0 / 0.35)" stroke="rgb(212 175 55 / 0.35)" />
        <line x1={x(trueMean)} x2={x(trueMean)} y1={M.top - 14} y2={axisY} stroke="var(--neon-teal)" strokeWidth={2} strokeDasharray="6 4" />
        <text x={x(trueMean)} y={M.top - 20} textAnchor="middle" className="fill-neon-teal font-mono" style={{ fontSize: 15 }}>
          {`true μ = ${formatPP(trueMean)}`}
        </text>
        {ladder.map((iv, i) => {
          const y = M.top + i * ROW + ROW / 2;
          return (
            <motion.g
              key={`${animateKey}-${i}`}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduce ? 0 : i * 0.008, duration: 0.2 }}
            >
              <title>{`Interval ${i + 1}: ${formatPP(iv.lo)} to ${formatPP(iv.hi)} — ${iv.hit ? "captured μ" : "missed μ"}`}</title>
              <rect x={M.left - 24} y={y - ROW / 2} width={W} height={ROW} fill="transparent" />
              <line
                x1={x(iv.lo)}
                x2={Math.max(x(iv.hi), x(iv.lo) + 1)}
                y1={y}
                y2={y}
                stroke={iv.hit ? "var(--gold)" : "var(--neon-red)"}
                strokeWidth={iv.hit ? 3 : 4}
                strokeLinecap="round"
              />
              {!iv.hit ? (
                <text x={M.left - 16} y={y + 4} textAnchor="middle" className="fill-neon-red-text font-mono" style={{ fontSize: 11 }}>
                  ✗
                </text>
              ) : null}
            </motion.g>
          );
        })}
        <line x1={M.left} x2={W - M.right} y1={axisY} y2={axisY} stroke="var(--gold)" strokeWidth={1.5} />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={axisY} y2={axisY + 6} stroke="var(--gold)" />
            <text x={x(t)} y={axisY + 22} textAnchor="middle" className="fill-ivory font-mono" style={{ fontSize: 14 }}>
              {tickLabel(t)}
            </text>
          </g>
        ))}
        <text x={W / 2} y={H - 4} textAnchor="middle" className="fill-smoke" style={{ fontSize: 13 }}>
          mean estimation error (pp)
        </text>
      </svg>
      <p className="text-smoke flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm">
        <span className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-1 w-6 rounded-full bg-gold" /> captured μ
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="text-neon-red-text font-mono">✗</span>
          <span aria-hidden className="inline-block h-1 w-6 rounded-full bg-neon-red" /> missed μ
        </span>
      </p>
    </figure>
  );
}

export function CoverageTab({ classErrors, conf: sessionConf }: { classErrors: number[]; conf: number }) {
  const canResample = classErrors.length >= 2;
  const [n, setN] = useState(10);
  const [confPct, setConfPct] = useState(Math.round(sessionConf * 100));
  const [source, setSource] = useState<"normal" | "class">("normal");
  const [reps, setReps] = useState(100);
  const [seed, setSeed] = useState(244);
  const [result, setResult] = useState<CoverageSummary | null>(null);
  const [prog, setProg] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSimWorker();
  const conf = confPct / 100;

  useEffect(() => {
    const population: Population =
      source === "class" && canResample ? { kind: "resample", values: classErrors } : { kind: "normal", mu: 0, sigma: 10 };
    const t = setTimeout(() => {
      run((api, isCurrent) =>
        api.coverage({ n, conf, reps, population }, seed, progress((p: Progress) => isCurrent() && setProg(p))),
      )
        .then((r) => {
          if (r) {
            setResult(r);
            setError(null);
          }
        })
        .catch(() => setError("The simulation stopped unexpectedly. Deal again."));
    }, 120);
    return () => clearTimeout(t);
  }, [n, conf, reps, seed, source, canResample, classErrors, run]);

  const classMean = canResample ? classErrors.reduce((a, b) => a + b, 0) / classErrors.length : null;

  return (
    <DecoPanel title="Coverage" kicker="Draw many classes, build an interval from each, count how many catch the truth">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
          <LabSlider label="Players per class (n)" value={n} min={2} max={100} step={1} display={String(n)} onChange={setN} />
          <LabSlider
            label="Confidence level"
            value={confPct}
            min={50}
            max={99}
            step={1}
            display={formatLevel(conf)}
            onChange={setConfPct}
          />
          <Segmented
            label="Population"
            value={source}
            onChange={setSource}
            options={[
              { value: "normal", label: "Normal (μ = 0, σ = 10)" },
              {
                value: "class",
                label: `Our class (${classErrors.length})`,
                disabled: !canResample,
                title: canResample ? undefined : "Needs at least 2 unflagged players",
              },
            ]}
          />
          <Segmented
            label="Classes drawn"
            value={reps}
            onChange={setReps}
            options={[100, 1000, 10000].map((v) => ({ value: v, label: count(v) }))}
          />
          <Button onClick={() => setSeed((s) => s + 1)} disabled={busy}>
            Deal new samples
          </Button>
        </div>

        <div className="min-h-2" aria-live="polite">
          {busy && prog ? <RunProgress done={prog.done} total={prog.total} label="Drawing samples" /> : null}
        </div>

        {error ? (
          <p role="alert" className="text-neon-red-text">
            {error}
          </p>
        ) : null}

        {result ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
            <Ladder ladder={result.ladder} trueMean={result.trueMean} animateKey={`${seed}-${source}`} />
            <div className="flex flex-col items-center gap-6 xl:w-[26rem]">
              <Scoreboard
                tiles={[
                  { label: "intervals", value: count(result.reps) },
                  { label: "captured", value: count(result.hits), tone: "teal" },
                  { label: "missed", value: count(result.reps - result.hits), tone: "red" },
                ]}
              />
              <Scoreboard
                tiles={[
                  { label: "capture rate", value: formatPct(result.rate) },
                  { label: "target", value: formatLevel(conf) },
                ]}
              />
              <Explain>
                <p>
                  {count(result.hits)} of {count(result.reps)} intervals captured the true mean ({formatPct(result.rate)}).
                  {result.reps > 100 ? " The ladder shows the first 100." : null}
                </p>
                <p>
                  Built this way, {formatLevel(conf)} of intervals capture μ in the long run. That is what &ldquo;we are{" "}
                  {formatLevel(conf)} confident&rdquo; means: the confidence is in the method. Any one interval either
                  captured μ or it didn&apos;t.
                </p>
                {source === "class" && classMean !== null ? (
                  <p className="text-smoke text-base">
                    Resampling our class: the true mean here is the class average ({formatPP(classMean)}). Lumpy or
                    skewed data can pull coverage below the target when n is small.
                  </p>
                ) : null}
              </Explain>
            </div>
          </div>
        ) : null}
      </div>
    </DecoPanel>
  );
}
