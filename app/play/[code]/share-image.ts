import type { SubmitResult } from "@/lib/game/submit";
import { signedPP, wrapLines } from "./result-format";

const W = 1080;
const H = 1350;

function cssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Art Deco corner: two nested L-lines plus a tick, mirrored by (sx, sy). */
function decoCorner(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.beginPath();
  ctx.moveTo(0, 70);
  ctx.lineTo(0, 0);
  ctx.lineTo(70, 0);
  ctx.moveTo(12, 70);
  ctx.lineTo(12, 12);
  ctx.lineTo(70, 12);
  ctx.moveTo(0, 26);
  ctx.lineTo(12, 26);
  ctx.moveTo(26, 0);
  ctx.lineTo(26, 12);
  ctx.stroke();
  ctx.restore();
}

/** Largest font size ≤ `max` (down to `min`) at which `text` fits in `width`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weightFamily: (px: number) => string, max: number, min: number, width: number) {
  for (let px = max; px > min; px -= 2) {
    ctx.font = weightFamily(px);
    if (ctx.measureText(text).width <= width) return;
  }
  ctx.font = weightFamily(min);
}

/**
 * Renders the result card as a 1080×1350 PNG (portrait, fits stories and chats).
 * Deliberately shows no per-hand true odds: everyone plays the same five hands, so a shared
 * image must not give the answers away while the table is open.
 */
export async function renderResultImage(result: SubmitResult, tableTitle: string): Promise<Blob> {
  const display = cssVar("--font-cinzel", "serif");
  const neon = cssVar("--font-monoton", "sans-serif");
  const sans = cssVar("--font-inter", "sans-serif");
  const mono = cssVar("--font-jetbrains", "monospace");
  const c = {
    night: cssVar("--night", "#0a0a0f"),
    gold: cssVar("--gold", "#d4af37"),
    goldSoft: cssVar("--gold-soft", "#f1d98a"),
    ivory: cssVar("--ivory", "#f5f0e1"),
    smoke: cssVar("--smoke", "#a39e93"),
    felt: cssVar("--felt", "#0b5d3b"),
    neonRed: cssVar("--neon-red", "#ff3b5c"),
    neonTeal: cssVar("--neon-teal", "#2ee6d6"),
  };

  // Faces not yet used on this page (e.g. Monoton on the "already played" path) must be loaded explicitly.
  if (document.fonts) {
    await Promise.all(
      [`64px ${neon}`, `700 84px ${display}`, `600 28px ${display}`, `700 96px ${mono}`, `32px ${sans}`].map((f) =>
        document.fonts.load(f).catch(() => []),
      ),
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  // Night floor with a faint warm lamp from the top (DESIGN §3).
  ctx.fillStyle = c.night;
  ctx.fillRect(0, 0, W, H);
  const lamp = ctx.createRadialGradient(W / 2, 0, 40, W / 2, 0, H * 0.85);
  lamp.addColorStop(0, "rgba(212,175,55,0.10)");
  lamp.addColorStop(1, "rgba(212,175,55,0)");
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, W, H);

  // Gold frame, inlay and Deco corners.
  ctx.strokeStyle = c.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, 48, 48, W - 96, H - 96, 36);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (const [x, y, sx, sy] of [
    [76, 76, 1, 1],
    [W - 76, 76, -1, 1],
    [76, H - 76, 1, -1],
    [W - 76, H - 76, -1, -1],
  ] as const) {
    decoCorner(ctx, x, y, sx, sy);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Neon sign: two words drawn separately (Monoton's space is nearly zero-width).
  ctx.font = `60px ${neon}`;
  const gap = 34;
  const w1 = ctx.measureText("ALL-IN").width;
  const w2 = ctx.measureText("INFERENCE").width;
  const left = W / 2 - (w1 + gap + w2) / 2;
  ctx.textAlign = "left";
  ctx.shadowBlur = 24;
  ctx.shadowColor = c.neonRed;
  ctx.fillStyle = "#ff8da0";
  ctx.fillText("ALL-IN", left, 190);
  ctx.shadowColor = c.neonTeal;
  ctx.fillStyle = "#b8fff8";
  ctx.fillText("INFERENCE", left + w1 + gap, 190);
  ctx.shadowBlur = 0;
  ctx.textAlign = "center";

  ctx.fillStyle = c.smoke;
  ctx.font = `30px ${sans}`;
  ctx.fillText(tableTitle.slice(0, 48), W / 2, 248);

  // Profile title (shrinks to fit) and blurb (wraps).
  ctx.font = `600 28px ${display}`;
  ctx.fillStyle = c.goldSoft;
  ctx.fillText("YOUR PROFILE", W / 2, 360);
  ctx.fillStyle = c.gold;
  ctx.shadowColor = "rgba(212,175,55,0.5)";
  ctx.shadowBlur = 16;
  fitFont(ctx, result.profile.title.toUpperCase(), (px) => `700 ${px}px ${display}`, 92, 56, W - 220);
  ctx.fillText(result.profile.title.toUpperCase(), W / 2, 460);
  ctx.shadowBlur = 0;

  ctx.fillStyle = c.ivory;
  ctx.font = `34px ${sans}`;
  const blurb = wrapLines(result.profile.blurb, W - 260, (s) => ctx.measureText(s).width).slice(0, 3);
  blurb.forEach((line, i) => ctx.fillText(line, W / 2, 530 + i * 46));

  // ♦ divider.
  const divY = 530 + blurb.length * 46 + 30;
  ctx.strokeStyle = c.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, divY);
  ctx.lineTo(W / 2 - 26, divY);
  ctx.moveTo(W / 2 + 26, divY);
  ctx.lineTo(W - 220, divY);
  ctx.stroke();
  ctx.fillStyle = c.gold;
  ctx.font = `30px ${sans}`;
  ctx.fillText("♦", W / 2, divY + 10);

  // Two felt tiles: average error and right decisions.
  const tileY = divY + 70;
  const tileW = 400;
  const tileH = 260;
  const tiles: [string, string, string][] = [
    ["AVERAGE ERROR", signedPP(result.meanError), "+ means guessed too high"],
    ["RIGHT DECISIONS", `${result.decisionsCorrect} / ${result.hands.length}`, "out of five hands"],
  ];
  tiles.forEach(([label, value, note], i) => {
    const x = W / 2 - tileW - 20 + i * (tileW + 40);
    ctx.fillStyle = c.felt;
    roundRect(ctx, x, tileY, tileW, tileH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();
    const cx = x + tileW / 2;
    ctx.fillStyle = c.goldSoft;
    ctx.font = `600 28px ${display}`;
    ctx.fillText(label, cx, tileY + 62);
    ctx.fillStyle = c.ivory;
    fitFont(ctx, value, (px) => `700 ${px}px ${mono}`, 88, 48, tileW - 40);
    ctx.fillText(value, cx, tileY + 170);
    ctx.fillStyle = "#cfe8dc";
    ctx.font = `26px ${sans}`;
    ctx.fillText(note, cx, tileY + 220);
  });

  ctx.font = `34px ${sans}`;
  ctx.fillStyle = c.ivory;
  ctx.fillText("Do you know your odds?", W / 2, H - 150);
  ctx.font = `26px ${sans}`;
  ctx.fillStyle = c.smoke;
  ctx.fillText("Points only — no real money.", W / 2, H - 104);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

export type ShareOutcome = "shared" | "downloaded" | "cancelled";

/**
 * Native share sheet with the PNG when supported (phones), otherwise a download.
 * Call it directly from the click handler with a pre-rendered blob: Safari drops the user
 * activation if anything slow is awaited first.
 */
export async function shareResultImage(blob: Blob, text: string): Promise<ShareOutcome> {
  const file = new File([blob], "all-in-inference-result.png", { type: "image/png" });
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "All-In Inference", text });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
      // fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}
