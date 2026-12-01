"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { createSession } from "@/app/actions/host";
import type { FormState } from "@/app/actions/host-schema";
import { StatSymbol } from "@/components/casino/stat-symbol";
import { SubmitButton } from "@/components/casino/submit-button";
import { cn } from "@/lib/utils";

const initial: FormState = { status: "idle" };

interface FieldProps {
  name: string;
  label: ReactNode;
  hint: string;
  defaultValue: string;
  errors?: string[];
  inputMode?: "decimal" | "text";
  className?: string;
}

function Field({ name, label, hint, defaultValue, errors, inputMode = "decimal", className }: FieldProps) {
  const id = `cs-${name}`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-display text-sm tracking-[0.1em] text-gold-soft">
        {label}
      </label>
      <input
        id={id}
        name={name}
        defaultValue={defaultValue}
        inputMode={inputMode}
        autoComplete="off"
        required
        aria-invalid={errors ? true : undefined}
        aria-describedby={`${id}-hint`}
        className="font-mono h-12 rounded-lg border border-gold/60 bg-black/50 px-3 text-base text-ivory aria-invalid:border-neon-red focus-visible:shadow-[0_0_16px_rgb(212_175_55/0.35)]"
      />
      <p id={`${id}-hint`} className={cn("text-xs", errors ? "text-neon-red-text" : "text-smoke")}>
        {errors?.[0] ?? hint}
      </p>
    </div>
  );
}

const DEFAULTS = { title: "", mu0: "0", p0: "0.5", alpha: "0.05", conf: "0.95" };

/** Title + the study's hypothesis parameters. Defaults match docs/ARCHITECTURE.md. */
export function CreateSessionForm() {
  const [state, action, pending] = useActionState(createSession, initial);
  const [attempt, setAttempt] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const fe = state.status === "error" ? state.fieldErrors : undefined;
  // React resets uncontrolled fields after an action; echo back what was typed.
  const v = { ...DEFAULTS, ...(state.status === "error" ? state.values : undefined) };

  useEffect(() => {
    if (state.status !== "error") return;
    formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={() => setAttempt((n) => n + 1)}
      className="grid gap-4 sm:grid-cols-2"
      noValidate
    >
      <Field
        name="title"
        label="Table name"
        hint="Shown on the projector, e.g. “MATH244 — Week 14”."
        defaultValue={v.title}
        inputMode="text"
        errors={fe?.title}
        className="sm:col-span-2"
      />
      <Field
        name="mu0"
        label={
          <>
            <StatSymbol base="μ" sub="0" /> (pp)
          </>
        }
        hint="H₀ mean estimation error. 0 = calibrated."
        defaultValue={v.mu0}
        inputMode="text" /* iOS decimal pads have no minus key */
        errors={fe?.mu0}
      />
      <Field
        name="p0"
        label={<StatSymbol base="p" sub="0" />}
        hint="H₀ correct-decision rate. 0.5 = coin flip."
        defaultValue={v.p0}
        errors={fe?.p0}
      />
      <Field
        name="alpha"
        label={<StatSymbol base="α" />}
        hint="Significance level of both tests."
        defaultValue={v.alpha}
        errors={fe?.alpha}
      />
      <Field
        name="conf"
        label="Confidence"
        hint="Level of both intervals as a decimal, e.g. 0.95."
        defaultValue={v.conf}
        errors={fe?.conf}
      />
      <p key={attempt} role="alert" className="text-sm text-neon-red-text empty:hidden sm:col-span-2">
        {state.status === "error" ? state.message : null}
      </p>
      <SubmitButton size="lg" pending={pending} pendingLabel="Opening table…" className="sm:col-span-2">
        Open a new table
      </SubmitButton>
    </form>
  );
}
