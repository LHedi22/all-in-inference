import { formatPP } from "@/lib/stats/format";

/** Error in pp with an explicit sign: "+12.3 pp", "−4.0 pp", "0.0 pp". */
export function signedPP(x: number): string {
  return Number(x.toFixed(1)) > 0 ? `+${formatPP(x)}` : formatPP(x);
}

export function shareText(profileTitle: string, meanError: number): string {
  return `I'm a ${profileTitle} at All-In Inference — average error ${signedPP(meanError)}. Do you know your odds?`;
}
