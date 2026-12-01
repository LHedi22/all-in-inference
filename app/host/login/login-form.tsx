"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { sendMagicLink } from "@/app/actions/host";
import type { FormState } from "@/app/actions/host-schema";
import { SubmitButton } from "@/components/casino/submit-button";
import { Button } from "@/components/ui/button";

const initial: FormState = { status: "idle" };

const LINK_ERROR =
  "That sign-in link didn't work. It may have expired, been used already, or been opened in a different browser than the one you requested it from. Request a new one below.";

export function LoginForm({ linkError }: { linkError?: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, initial);
  const [dismissed, setDismissed] = useState<FormState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const sentHeading = useRef<HTMLHeadingElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);

  const showSent = state.status === "sent" && state !== dismissed;

  useEffect(() => {
    if (showSent) sentHeading.current?.focus();
  }, [showSent]);

  if (showSent) {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <h3
          ref={sentHeading}
          tabIndex={-1}
          className="font-display text-lg tracking-[0.08em] text-gold uppercase outline-none"
        >
          Check your email
        </h3>
        <p className="text-ivory">
          We sent a sign-in link to <span className="font-mono">{state.email}</span>. Open it in this
          browser to reach the pit boss board.
        </p>
        <Button
          variant="link"
          onClick={() => {
            setDismissed(state);
            requestAnimationFrame(() => emailInput.current?.focus());
          }}
        >
          Use a different email
        </Button>
      </div>
    );
  }

  const error =
    state.status === "error" ? state.message : linkError && attempt === 0 ? LINK_ERROR : null;
  const typed =
    state.status === "error"
      ? state.values?.email
      : state.status === "sent"
        ? state.email
        : undefined;

  return (
    <form
      action={action}
      onSubmit={() => setAttempt((n) => n + 1)}
      className="flex w-full flex-col gap-4"
      noValidate
    >
      <label htmlFor={id} className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">
        Host email
      </label>
      <input
        ref={emailInput}
        id={id}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={typed ?? ""}
        aria-invalid={state.status === "error" ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        className="h-12 rounded-lg border border-gold/60 bg-black/50 px-4 text-base text-ivory placeholder:text-smoke focus-visible:shadow-[0_0_16px_rgb(212_175_55/0.35)]"
        placeholder="you@university.edu"
      />
      {/* Keyed on the attempt so a repeated identical error is announced again. */}
      <p key={attempt} id={`${id}-err`} role="alert" className="text-sm text-neon-red-text empty:hidden">
        {error}
      </p>
      <SubmitButton size="lg" pending={pending} pendingLabel="Sending…">
        Send magic link
      </SubmitButton>
    </form>
  );
}
