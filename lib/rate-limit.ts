interface Options {
  limit: number;
  windowMs: number;
  /** Injected clock for tests. */
  now?: () => number;
  /** Upper bound on tracked keys; oldest are evicted first. */
  maxKeys?: number;
}

/**
 * In-memory sliding-window limiter. Keys (e.g. IPs) live only in process memory and are never stored.
 * On serverless hosts each instance has its own window — enough to stop a single client hammering,
 * backed by the database's unique (session_id, device_id) constraint.
 */
export function createRateLimiter({ limit, windowMs, now = Date.now, maxKeys = 10_000 }: Options) {
  const hits = new Map<string, number[]>();

  function hit(key: string): boolean {
    const t = now();
    const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
    const allowed = recent.length < limit;
    if (allowed) recent.push(t);
    hits.delete(key); // re-insert to keep Map order = least recently used first
    hits.set(key, recent);
    while (hits.size > maxKeys) {
      const oldest = hits.keys().next().value;
      if (oldest === undefined) break;
      hits.delete(oldest);
    }
    return allowed;
  }

  return { hit, size: () => hits.size };
}
