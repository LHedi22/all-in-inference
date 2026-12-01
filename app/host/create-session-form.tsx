"use client";

import { useActionState } from "react";
import { createSession } from "@/app/actions/host";
import type { FormState } from "@/app/actions/host-schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initial: FormState = { status: "idle" };

interface FieldProps {
  name: string;
  label: string;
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
        aria-invalid={errors ? true : undefined}
        aria-describedby={`${id}-hint`}
        className="font-mono h-12 rounded-lg border border-gold/60 bg-black/50 px-3 text-base text-ivory aria-invalid:border-neon-red focus-visible:shadow-[0_0_16px_rgb(212_175_55/0.35)]"
      />
      <p id={`${id}-hint`} className={cn("text-xs", errors ? "text-[#ff7088]" : "text-smoke")}>
        {errors?.[0] ?? hint}
      </p>
    </div>
  );
}

/** Title + the study's hypothesis parameters. Defaults match docs/ARCHITECTURE.md. */
export function CreateSessionForm() {
  const [state, action, pending] = useActionState(createSession, initial);
  const fe = state.status === "error" ? state.fieldErrors : undefined;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field
        name="title"
        label="Table name"
        hint="Shown on the projector, e.g. “MATH244 — Week 14”."
        defaultValue=""
        inputMode="text"
        errors={fe?.title}
        className="sm:col-span-2"
      />
      <Field name="mu0" label="μ₀ (pp)" hint="H₀ mean estimation error. 0 = calibrated." defaultValue="0" errors={fe?.mu0} />
      <Field name="p0" label="p₀" hint="H₀ correct-decision rate. 0.5 = coin flip." defaultValue="0.5" errors={fe?.p0} />
      <Field name="alpha" label="α" hint="Significance level of both tests." defaultValue="0.05" errors={fe?.alpha} />
      <Field name="conf" label="Confidence" hint="Level of both intervals, e.g. 0.95." defaultValue="0.95" errors={fe?.conf} />
      {state.status === "error" ? (
        <p role="alert" className="text-sm text-[#ff7088] sm:col-span-2">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending} className="sm:col-span-2">
        {pending ? "Opening table…" : "Open a new table"}
      </Button>
    </form>
  );
}
