export function assertLevel(name: string, x: number): void {
  if (!Number.isFinite(x) || x <= 0 || x >= 1) {
    throw new RangeError(`${name} must be strictly between 0 and 1, got ${x}`);
  }
}

export function assertFinite(name: string, x: number): void {
  if (!Number.isFinite(x)) throw new RangeError(`${name} must be a finite number, got ${x}`);
}
