"use client";

import * as Comlink from "comlink";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SimApi } from "@/workers/sim-api";

type Remote = Comlink.Remote<SimApi>;

/**
 * One Web Worker per lab tab, created on first use. Starting a run while another is in flight
 * terminates the old worker, so a stale run can never overwrite a newer one.
 */
export function useSimWorker() {
  const ref = useRef<{ worker: Worker; api: Remote } | null>(null);
  const generation = useRef(0);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);

  const stop = useCallback(() => {
    ref.current?.worker.terminate();
    ref.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const run = useCallback(
    async <T>(task: (api: Remote, isCurrent: () => boolean) => Promise<T>): Promise<T | null> => {
      if (inFlight.current) stop();
      const gen = ++generation.current;
      const isCurrent = () => gen === generation.current;
      if (!ref.current) {
        const worker = new Worker(new URL("../../../../workers/sim.worker.ts", import.meta.url), { type: "module" });
        ref.current = { worker, api: Comlink.wrap<SimApi>(worker) };
      }
      inFlight.current = true;
      setBusy(true);
      try {
        const out = await task(ref.current.api, isCurrent);
        return isCurrent() ? out : null;
      } catch (e) {
        if (!isCurrent()) return null; // the worker was terminated by a newer run
        throw e;
      } finally {
        if (isCurrent()) {
          inFlight.current = false;
          setBusy(false);
        }
      }
    },
    [stop],
  );

  return { run, busy };
}

/** Wraps a progress callback so it can cross into the worker. */
export const progress = Comlink.proxy;
