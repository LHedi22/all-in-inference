"use client";

import { useCallback, useEffect, useRef } from "react";
import type { SfxName } from "@/lib/sfx/synth";
import { useSoundEnabled } from "./sound-toggle";

let ctx: AudioContext | null = null;
const buffers = new Map<SfxName, Promise<AudioBuffer | null>>();

function load(name: SfxName): Promise<AudioBuffer | null> {
  let p = buffers.get(name);
  if (!p) {
    p = fetch(`/sfx/${name}.wav`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((b) => ctx!.decodeAudioData(b))
      .catch(() => null); // a missing sound is never an error the player sees
    buffers.set(name, p);
  }
  return p;
}

/**
 * The one way to play a sound (DESIGN.md §7). Silent unless the player turned sound on; files
 * are fetched only after that, the first time each one is needed.
 */
export function useSfx() {
  const [on] = useSoundEnabled();
  const onRef = useRef(on);
  useEffect(() => {
    onRef.current = on;
    if (on && typeof window !== "undefined" && "AudioContext" in window) {
      ctx ??= new AudioContext();
      void load("flick");
      void load("clack");
    }
  }, [on]);

  return useCallback((name: SfxName, { volume = 0.5, delayMs = 0 } = {}) => {
    if (!onRef.current || !ctx) return;
    const c = ctx;
    if (c.state === "suspended") void c.resume();
    void load(name).then((buf) => {
      if (!buf || !onRef.current) return;
      const src = c.createBufferSource();
      const gain = c.createGain();
      gain.gain.value = volume;
      src.buffer = buf;
      src.connect(gain).connect(c.destination);
      src.start(c.currentTime + delayMs / 1000);
    });
  }, []);
}
