"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { primeAudio } from "./use-sfx";

const KEY = "aii:sound";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** Muted by default on first visit; remembered in localStorage. */
export function useSoundEnabled(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "on",
    () => false,
  );
  const set = (next: boolean) => {
    localStorage.setItem(KEY, next ? "on" : "off");
    listeners.forEach((l) => l());
  };
  return [on, set];
}

export function SoundToggle({ className }: { className?: string }) {
  const [on, setOn] = useSoundEnabled();
  return (
    <button
      type="button"
      onClick={() => {
        if (!on) primeAudio(); // inside the tap, so iOS unlocks audio
        setOn(!on);
      }}
      aria-pressed={on}
      aria-label={on ? "Sound on — tap to mute" : "Sound off — tap to unmute"}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full border border-gold/60 bg-black/50 text-gold-soft transition-shadow hover:shadow-[0_0_14px_rgb(212_175_55/0.35)]",
        className,
      )}
    >
      {on ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
    </button>
  );
}
