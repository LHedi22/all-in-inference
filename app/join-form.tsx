"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";

const CODE = /^[A-Z0-9]{4,8}$/;

/** "TAKE A SEAT": enter the table code shown on the projector, or scan the QR code. */
export function JoinForm() {
  const router = useRouter();
  const id = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!CODE.test(c)) {
      setError("Enter the 4–8 character table code from the screen.");
      return;
    }
    router.push(`/play/${c}`);
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-xs flex-col items-center gap-3" noValidate>
      <label htmlFor={id} className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">
        Table code
      </label>
      <input
        id={id}
        value={code}
        onChange={(e) => {
          setCode(e.target.value.toUpperCase());
          setError(null);
        }}
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={8}
        placeholder="K7Q2"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        className="font-mono tabular h-14 w-full rounded-lg border border-gold/60 bg-black/50 text-center text-3xl tracking-[0.3em] text-ivory placeholder:text-smoke focus-visible:shadow-[0_0_16px_rgb(212_175_55/0.35)]"
      />
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-center text-sm text-neon-red-text">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full">
        Take a seat
      </Button>
    </form>
  );
}
