"use client";

import { useActionState, useId } from "react";
import { sendMagicLink } from "@/app/actions/host";
import type { FormState } from "@/app/actions/host-schema";
import { Button } from "@/components/ui/button";

const initial: FormState = { status: "idle" };

export function LoginForm({ linkError }: { linkError?: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, initial);
  const id = useId();

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <p className="font-display text-lg tracking-[0.08em] text-gold uppercase">Check your email</p>
        <p className="text-ivory">
          We sent a sign-in link to <span className="font-mono">{state.email}</span>. Open it on this
          device to reach the pit boss board.
        </p>
      </div>
    );
  }

  const error =
    state.status === "error"
      ? state.message
      : linkError
        ? "That sign-in link has expired or was already used. Request a new one."
        : null;

  return (
    <form action={action} className="flex w-full flex-col gap-4" noValidate>
      <label htmlFor={id} className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">
        Host email
      </label>
      <input
        id={id}
        name="email"
        type="email"
        autoComplete="email"
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        className="h-12 rounded-lg border border-gold/60 bg-black/50 px-4 text-base text-ivory placeholder:text-smoke focus-visible:shadow-[0_0_16px_rgb(212_175_55/0.35)]"
        placeholder="you@university.edu"
      />
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-sm text-[#ff7088]">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Send magic link"}
      </Button>
    </form>
  );
}
