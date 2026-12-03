import { mulberry32 } from "../random";

/**
 * Original, synthesised sound effects (DESIGN.md §7): no recorded or third-party audio, so no
 * licence to track. `pnpm sfx` renders them to public/sfx/*.wav. Pure functions, seeded.
 */
export const SFX_RATE = 22_050;

const env = (t: number, tau: number) => Math.exp(-t / tau);

/** Short attack ramp so a sound never starts with a click. */
function fadeIn(xs: Float32Array, ms: number) {
  const n = Math.max(1, Math.round((SFX_RATE * ms) / 1000));
  for (let i = 0; i < Math.min(n, xs.length); i++) xs[i] *= i / n;
  return xs;
}

function normalise(xs: Float32Array, to: number) {
  const p = xs.reduce((m, x) => Math.max(m, Math.abs(x)), 0) || 1;
  for (let i = 0; i < xs.length; i++) xs[i] *= to / p;
  return xs;
}

/** A card sliding off the deck: a bright, high-passed burst of noise that dies in ~30 ms. */
export function cardFlick(seed = 1): Float32Array {
  const rng = mulberry32(seed);
  const out = new Float32Array(Math.round(SFX_RATE * 0.09));
  let prevIn = 0;
  let prevOut = 0;
  let lp = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SFX_RATE;
    const noise = rng() * 2 - 1;
    // one-pole high-pass (~1.5 kHz) then a gentle low-pass (~7 kHz): papery, not hissy
    const hp = 0.7 * (prevOut + noise - prevIn);
    prevIn = noise;
    prevOut = hp;
    lp += 0.85 * (hp - lp);
    out[i] = lp * env(t, 0.014);
  }
  return normalise(fadeIn(out, 2), 0.6);
}

/** Two clay chips knocking together: two short ringing impacts, the second softer. */
export function chipClack(seed = 1): Float32Array {
  const rng = mulberry32(seed);
  const out = new Float32Array(Math.round(SFX_RATE * 0.16));
  const partials = [2_350, 3_900, 5_600].map((f) => f * (0.97 + 0.06 * rng()));
  for (const [start, gain] of [
    [0, 1],
    [0.038 + 0.01 * rng(), 0.55],
  ] as const) {
    const s0 = Math.round(start * SFX_RATE);
    for (let i = s0; i < out.length; i++) {
      const t = (i - s0) / SFX_RATE;
      let v = 0.35 * (rng() * 2 - 1) * env(t, 0.002); // the hit
      partials.forEach((f, k) => {
        v += (Math.sin(2 * Math.PI * f * t) * env(t, 0.012 / (k + 1))) / (k + 1);
      });
      out[i] += gain * v;
    }
  }
  return normalise(fadeIn(out, 1), 0.7);
}

export const SFX = { flick: cardFlick, clack: chipClack } as const;
export type SfxName = keyof typeof SFX;

/** 16-bit mono PCM WAV. */
export function encodeWav(samples: Float32Array, rate: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(bytes.buffer);
  const tag = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  tag(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  tag(36, "data");
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => {
    const c = Math.max(-1, Math.min(1, x));
    v.setInt16(44 + 2 * i, Math.round(c < 0 ? c * 32768 : c * 32767), true);
  });
  return bytes;
}
