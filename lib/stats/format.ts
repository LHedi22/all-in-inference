const MINUS = "−";

function signed(x: number, digits: number): string {
  const s = Math.abs(x).toFixed(digits);
  return x < 0 && Number(s) !== 0 ? `${MINUS}${s}` : s;
}

/** A value already in percentage points, 1 decimal: "3.1 pp". */
export function formatPP(x: number): string {
  return `${signed(x, 1)} pp`;
}

/** A proportion in [0, 1] as a percentage, 1 decimal: "62.5%". */
export function formatPct(p: number): string {
  return `${signed(p * 100, 1)}%`;
}

/** A p-value to 4 decimals, or "< 0.0001". */
export function formatP(p: number): string {
  return p < 0.0001 ? "< 0.0001" : p.toFixed(4);
}

/** A test statistic to 2 decimals (∞ for degenerate cases). */
export function formatStat(x: number): string {
  if (x === Infinity) return "∞";
  if (x === -Infinity) return `${MINUS}∞`;
  return signed(x, 2);
}

/** A level such as 0.95 as "95%". */
export function formatLevel(x: number): string {
  return `${Number((x * 100).toFixed(1))}%`;
}
