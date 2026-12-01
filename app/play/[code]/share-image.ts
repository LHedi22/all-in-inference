import type { SubmitResult } from "@/lib/game/submit";
import { signedPP } from "./result-format";

const W = 1080;
const H = 1350;

function fontVar(name: string, fallback: string): string {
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

/** Renders the result card as a 1080×1350 PNG (portrait, fits stories and chats). */
export async function renderResultImage(result: SubmitResult, tableTitle: string): Promise<Blob> {
  await document.fonts?.ready;
  const display = fontVar("--font-cinzel", "serif");
  const neon = fontVar("--font-monoton", "sans-serif");
  const sans = fontVar("--font-inter", "sans-serif");
  const mono = fontVar("--font-jetbrains", "monospace");

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  // Night floor with a warm lamp from the top.
  ctx.fillStyle = "#0a0a0f";
  ctx.fillRect(0, 0, W, H);
  const lamp = ctx.createRadialGradient(W / 2, 0, 40, W / 2, 0, H * 0.9);
  lamp.addColorStop(0, "rgba(212,175,55,0.22)");
  lamp.addColorStop(1, "rgba(212,175,55,0)");
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, W, H);

  // Gold frame with inlay.
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 4;
  roundRect(ctx, 48, 48, W - 96, H - 96, 36);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(212,175,55,0.5)";
  roundRect(ctx, 64, 64, W - 128, H - 128, 28);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.shadowColor = "#ff3b5c";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#ffd0d8";
  ctx.font = `64px ${neon}`;
  ctx.fillText("ALL-IN INFERENCE", W / 2, 180);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#a39e93";
  ctx.font = `30px ${sans}`;
  ctx.fillText(tableTitle.slice(0, 48), W / 2, 236);

  ctx.fillStyle = "#d4af37";
  ctx.shadowColor = "rgba(212,175,55,0.5)";
  ctx.shadowBlur = 16;
  ctx.font = `700 84px ${display}`;
  ctx.fillText(result.profile.title.toUpperCase(), W / 2, 360, W - 180);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#f5f0e1";
  ctx.font = `32px ${sans}`;
  ctx.fillText(result.profile.blurb, W / 2, 420, W - 180);

  // Per-hand rows.
  const top = 490;
  const rowH = 82;
  const cols = [180, 410, 630, 845];
  ctx.font = `600 26px ${display}`;
  ctx.fillStyle = "#f1d98a";
  ["HAND", "YOUR GUESS", "TRUE ODDS", "ERROR"].forEach((h, i) => ctx.fillText(h, cols[i], top));
  result.hands.forEach((h, i) => {
    const y = top + 70 + i * rowH;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.03)" : "rgba(11,93,59,0.35)";
    roundRect(ctx, 110, y - 50, W - 220, rowH - 12, 14);
    ctx.fill();
    ctx.font = `600 40px ${mono}`;
    ctx.fillStyle = "#f5f0e1";
    ctx.fillText(String(h.index + 1), cols[0], y);
    ctx.fillText(`${h.estimate}%`, cols[1], y);
    ctx.fillText(`${h.trueEquityPct.toFixed(1)}%`, cols[2], y);
    ctx.fillStyle = Math.abs(h.error) <= 10 ? "#2ee6d6" : "#ff7088";
    ctx.font = `600 36px ${mono}`;
    ctx.fillText(signedPP(h.error), cols[3], y);
  });

  const sumY = top + 70 + result.hands.length * rowH + 30;
  ctx.font = `600 28px ${display}`;
  ctx.fillStyle = "#f1d98a";
  ctx.fillText("AVERAGE ERROR", W / 2, sumY);
  ctx.font = `700 96px ${mono}`;
  ctx.fillStyle = "#d4af37";
  ctx.fillText(signedPP(result.meanError), W / 2, sumY + 100);
  ctx.font = `28px ${sans}`;
  ctx.fillStyle = "#a39e93";
  ctx.fillText(`Right decisions: ${result.decisionsCorrect} of ${result.hands.length}`, W / 2, sumY + 156);

  ctx.font = `30px ${sans}`;
  ctx.fillStyle = "#f5f0e1";
  ctx.fillText("Do you know your odds?", W / 2, H - 132);
  ctx.font = `24px ${sans}`;
  ctx.fillStyle = "#a39e93";
  ctx.fillText("Points only — no real money.", W / 2, H - 92);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

export type ShareOutcome = "shared" | "downloaded" | "cancelled";

/** Native share sheet with the PNG when supported (phones), otherwise a download. */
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
