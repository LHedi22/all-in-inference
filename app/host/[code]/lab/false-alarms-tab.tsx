"use client";

import { useEffect, useId, useState } from "react";
import { DecoPanel, Scoreboard } from "@/components/casino";
import { Button } from "@/components/ui/button";
import { formatPct, formatPP } from "@/lib/stats/format";
import { cn } from "@/lib/utils";
import { P_BINS, type FalseAlarmSummary, type RunProgress as Progress } from "@/workers/sim-api";
import { ChartScroll, count, Explain, LabSlider, LiveResult, RunProgress, Segmented, useBig, useLegendClass, useSvgScale } from "./lab-ui";
import { progress, useSimWorker } from "./use-sim-worker";

const SIGMA = 10;
const fmtAlpha = (a: number) => a.toFixed(2);

/** Histogram of the p-values: flat under H₀; bars left of α are the false alarms. */
function PValueHistogram({ bins, alpha, reps }: { bins: number[]; alpha: number; reps: number }) {
  const id = useId();
  const k = useSvgScale();
  const legend = useLegendClass();
  const fs = (px: number) => ({ fontSize: px * k });
  const W = 760;
  const H = 260 + 40 * k;
  const M = { left: 24, right: 24, top: 14 + 16 * k, bottom: 22 + 30 * k };
  const maxC = Math.max(1, ...bins) * 1.1;
  const bw = (W - M.left - M.right) / P_BINS;
  const y = (c: number) => H - M.bottom - (c / maxC) * (H - M.top - M.bottom);
  const x = (p: number) => M.left + p * (W - M.left - M.right);
  const expected = reps / P_BINS;
  const cut = Math.round(alpha * P_BINS);
  const rejected = bins.slice(0, cut).reduce((a, b) => a + b, 0);
  return (
    <figure aria-labelledby={id} className="w-full">
      <figcaption id={id} className={cn("font-display text-center tracking-[0.12em] text-gold-soft uppercase", k > 1 ? "text-xl" : "text-sm")}>
        p-values of all {count(reps)} tests
        <span className="sr-only">
          : roughly flat at about {Math.round(expected)} per 0.01-wide bin; {count(rejected)} p-values fall at or below α ={" "}
          {fmtAlpha(alpha)}.
        </span>
      </figcaption>
      <ChartScroll label="p-value histogram">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden>
          {bins.map((c, j) => (
            <rect
              key={j}
              x={x(j / P_BINS) + 0.5}
              y={y(c)}
              width={Math.max(0.5, bw - 1)}
              height={H - M.bottom - y(c)}
              fill={j < cut ? "var(--neon-red)" : "var(--neon-teal)"}
              opacity={j < cut ? 1 : 0.55}
            />
          ))}
          <line x1={M.left} x2={W - M.right} y1={y(expected)} y2={y(expected)} stroke="var(--ivory)" strokeDasharray="5 5" strokeWidth={1.5} />
          <line x1={x(alpha)} x2={x(alpha)} y1={M.top - 6} y2={H - M.bottom} stroke="var(--neon-red)" strokeWidth={2} />
          <text x={x(alpha) + 6} y={M.top + 4} className="fill-neon-red-text font-mono" style={fs(15)}>
            {`α = ${fmtAlpha(alpha)}`}
          </text>
          <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke="var(--gold)" strokeWidth={1.5} />
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
            <text key={t} x={x(t)} y={H - M.bottom + 8 + 15 * k} textAnchor="middle" className="fill-ivory font-mono" style={fs(14)}>
              {t.toFixed(1)}
            </text>
          ))}
          <text x={W / 2} y={H - 4} textAnchor="middle" className="fill-smoke" style={fs(13)}>
            p-value (red: rejected H₀, a false alarm)
          </text>
        </svg>
      </ChartScroll>
      <p className={cn(legend, "text-center")}>Dashed line: the flat level H₀ predicts (p-values are uniform when H₀ is true).</p>
    </figure>
  );
}

/** Rejection rate at every α from the same tests, against the diagonal "rate = α". */
function RateCurve({ curve, alpha }: { curve: FalseAlarmSummary["curve"]; alpha: number }) {
  const id = useId();
  const k = useSvgScale();
  const fs = (px: number) => ({ fontSize: px * k });
  const W = 440;
  const H = 260 + 40 * k;
  const M = { left: 24 + 28 * k, right: 16 + 16 * k, top: 20, bottom: 22 + 30 * k };
  const MAX = 0.2;
  const x = (a: number) => M.left + (a / MAX) * (W - M.left - M.right);
  const y = (r: number) => H - M.bottom - (Math.min(r, MAX * 1.25) / (MAX * 1.25)) * (H - M.top - M.bottom);
  const at = curve.reduce((best, c) => (Math.abs(c.alpha - alpha) < Math.abs(best.alpha - alpha) ? c : best), curve[0]);
  return (
    <figure aria-labelledby={id} className="w-full">
      <figcaption id={id} className={cn("font-display text-center tracking-[0.12em] text-gold-soft uppercase", k > 1 ? "text-xl" : "text-sm")}>
        False-alarm rate vs <span className="normal-case">α</span>
        <span className="sr-only">
          : the simulated rate follows the line rate = α; at α = {fmtAlpha(at.alpha)} it is {formatPct(at.rate)}.
        </span>
      </figcaption>
      <ChartScroll label="False-alarm rate chart">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden>
          {[0, 0.05, 0.1, 0.15, 0.2].map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={M.top} y2={H - M.bottom} className="stroke-gold/15" />
              <text x={x(t)} y={H - M.bottom + 8 + 15 * k} textAnchor="middle" className="fill-ivory font-mono" style={fs(14)}>
                {t.toFixed(2)}
              </text>
              <text x={M.left - 8} y={y(t) + 5} textAnchor="end" className="fill-ivory font-mono" style={fs(14)}>
                {`${Math.round(t * 100)}%`}
              </text>
            </g>
          ))}
          <line x1={x(0)} y1={y(0)} x2={x(MAX)} y2={y(MAX)} stroke="var(--ivory)" strokeDasharray="5 5" strokeWidth={1.5} />
          <text x={x(0.12)} y={y(0.155)} textAnchor="end" className="fill-ivory" style={fs(14)}>
            rate = α
          </text>
          <polyline
            points={[`${x(0)},${y(0)}`, ...curve.map((c) => `${x(c.alpha)},${y(c.rate)}`)].join(" ")}
            fill="none"
            stroke="var(--gold)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <circle cx={x(at.alpha)} cy={y(at.rate)} r={7} fill="var(--neon-red)" stroke="var(--night)" strokeWidth={2} />
          <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke="var(--gold)" strokeWidth={1.5} />
          <text x={(W + M.left) / 2} y={H - 4} textAnchor="middle" className="fill-smoke" style={fs(13)}>
            α (significance level)
          </text>
        </svg>
      </ChartScroll>
    </figure>
  );
}

export function FalseAlarmsTab({ mu0, alpha: sessionAlpha, enabled }: { mu0: number; alpha: number; enabled: boolean }) {
  const big = useBig();
  const [n, setN] = useState(30);
  const [alpha, setAlpha] = useState(Math.min(0.2, Math.max(0.01, Math.round(sessionAlpha * 100) / 100)));
  const [reps, setReps] = useState(1000);
  const [seed, setSeed] = useState(244);
  const [result, setResult] = useState<FalseAlarmSummary | null>(null);
  const [prog, setProg] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSimWorker();

  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => {
      run((api, isCurrent) =>
        api.falseAlarms({ n, sigma: SIGMA, mu0, alpha, reps }, seed, progress((p: Progress) => isCurrent() && setProg(p))),
      )
        .then((r) => {
          if (r) {
            setResult(r);
            setError(null);
          }
        })
        .catch(() => setError("The simulation stopped unexpectedly. Run it again."));
    }, 120);
    return () => clearTimeout(t);
  }, [enabled, n, alpha, reps, seed, mu0, run]);

  // "Calibrated" means a true mean error of 0; with another μ₀ the players simply sit exactly at μ₀.
  const calibrated = mu0 === 0;
  const tileSize = big ? "projector" : "md";

  return (
    <DecoPanel
      title="False Alarms"
      kicker={
        calibrated
          ? "Players who are perfectly calibrated: how often does the test still cry “overconfident”?"
          : "H₀ is true for every simulated class: how often does the test still reject it?"
      }
      size={tileSize}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
          <LabSlider label="Players per class (n)" value={n} min={2} max={100} step={1} display={String(n)} onChange={setN} />
          <LabSlider
            label={
              <>
                Significance level <span className="normal-case">α</span>
              </>
            }
            value={alpha}
            min={0.01}
            max={0.2}
            step={0.01}
            display={fmtAlpha(alpha)}
            onChange={(v) => setAlpha(Math.round(v * 100) / 100)}
          />
          <Segmented
            label="Classes simulated"
            value={reps}
            onChange={setReps}
            options={[1000, 10000].map((v) => ({ value: v, label: count(v) }))}
          />
          <Button className="ml-auto" onClick={() => setSeed((s) => s + 1)}>
            Simulate new classes
          </Button>
        </div>

        <div className="min-h-2">{busy && prog ? <RunProgress done={prog.done} total={prog.total} label="Running tests" /> : null}</div>
        <LiveResult
          text={result && !busy ? `${count(result.rejections)} false alarms in ${count(result.reps)} classes: ${formatPct(result.rate)} at α = ${fmtAlpha(alpha)}.` : ""}
        />

        {error ? (
          <p role="alert" className="text-neon-red-text">
            {error}
          </p>
        ) : null}

        {result ? (
          <>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <PValueHistogram bins={result.pBins} alpha={alpha} reps={result.reps} />
              <RateCurve curve={result.curve} alpha={alpha} />
            </div>
            <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
              <Scoreboard
                size={tileSize}
                tiles={[
                  { label: "classes", value: count(result.reps) },
                  { label: "false alarms", value: count(result.rejections), tone: "red" },
                  { label: "rate", value: formatPct(result.rate) },
                ]}
              />
              <Explain dim={busy}>
                <p>
                  {calibrated
                    ? `Every one of these ${count(result.reps)} simulated classes of ${n} players was perfectly calibrated: their true mean error is 0 pp = μ₀`
                    : `In every one of these ${count(result.reps)} simulated classes of ${n} players, the true mean error is exactly μ₀ = ${formatPP(mu0)}`}{" "}
                  (individual errors spread with σ = {SIGMA} pp). H₀ is true every time.
                </p>
                <p>
                  Still, {count(result.rejections)} one-sided t tests rejected H₀ at α = {fmtAlpha(alpha)}: a false-alarm rate
                  of {formatPct(result.rate)}. That is the Type I error rate. When H₀ is true, a test at level α wrongly
                  rejects it about α of the time.
                </p>
              </Explain>
            </div>
          </>
        ) : null}
      </div>
    </DecoPanel>
  );
}
