import { CALIBRATED_MAE } from "@/lib/game/profile";
import { formatPP } from "@/lib/stats/format";

/** Error in pp with an explicit sign: "+12.3 pp", "−4.0 pp", "0.0 pp". */
export function signedPP(x: number): string {
  return Number(x.toFixed(1)) > 0 ? `+${formatPP(x)}` : formatPP(x);
}

/** Error as shown (1 decimal, no unit): "+12.3", "−4.0". */
export function signedNumber(x: number): string {
  return signedPP(x).replace(/ pp$/, "");
}

/**
 * "Close" guess for colouring: |error| ≤ the Calibrated Pro threshold, judged on the value as
 * displayed so the colour never disagrees with the number. A game band, not a statistical one.
 */
export function isClose(error: number): boolean {
  return Math.abs(Number(error.toFixed(1))) <= CALIBRATED_MAE;
}

export function shareText(profileTitle: string, meanError: number): string {
  return `I'm a ${profileTitle} at All-In Inference — average error ${signedPP(meanError)}. Do you know your odds?`;
}

/** Greedy word wrap for canvas text; `measure` returns a width (ctx.measureText in the browser). */
export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
