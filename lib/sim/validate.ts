export function assertInt(name: string, x: number, min: number): void {
  if (!Number.isInteger(x) || x < min) throw new Error(`${name} must be an integer ≥ ${min}`);
}

export function assertOpenUnit(name: string, x: number): void {
  if (!(x > 0 && x < 1)) throw new Error(`${name} must be strictly between 0 and 1`);
}

export function assertPositive(name: string, x: number): void {
  if (!(Number.isFinite(x) && x > 0)) throw new Error(`${name} must be a positive number`);
}

export function assertFiniteValues(name: string, xs: readonly number[]): void {
  if (xs.length === 0) throw new Error(`${name} must not be empty`);
  xs.forEach((x, i) => {
    if (!Number.isFinite(x)) throw new Error(`${name}[${i}] must be a finite number`);
  });
}
