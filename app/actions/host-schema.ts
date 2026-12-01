import { z } from "zod";

/** A numeric form field: rejects blanks (instead of coercing them to 0) with one friendly message. */
function numberField(min: number, max: number, message: string, opts: { exclusive?: boolean } = {}) {
  const n = z.number({ error: message }).refine(Number.isFinite, message);
  return z
    .string({ error: message })
    .trim()
    .min(1, message)
    .transform(Number)
    .pipe(
      opts.exclusive
        ? n.refine((v) => v > min && v < max, message)
        : n.refine((v) => v >= min && v <= max, message),
    );
}

/** Shared by the host actions and their forms. Form fields arrive as strings. */
export const createSessionSchema = z.object({
  title: z
    .string({ error: "Give the table a name" })
    .trim()
    .min(1, "Give the table a name")
    .max(80, "80 characters at most"),
  mu0: numberField(-50, 50, "Enter a number from −50 to 50 pp (0 = calibrated)"),
  p0: numberField(0, 1, "Enter a decimal strictly between 0 and 1 (e.g. 0.5)", { exclusive: true }),
  alpha: numberField(0.001, 0.2, "Enter a decimal from 0.001 to 0.2 (e.g. 0.05)"),
  conf: numberField(0.8, 0.999, "Enter a decimal from 0.80 to 0.999 (e.g. 0.95)"),
});
export type CreateSessionInput = z.infer<typeof createSessionSchema>;

export const hostLoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
});

export type FormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Record<string, string[] | undefined>;
      /** What the user typed, so React's post-action form reset doesn't wipe it. */
      values?: Record<string, string>;
    }
  | { status: "sent"; email: string };

/** String values of a submitted form (files dropped), for echoing back in an error state. */
export function formValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData) if (typeof v === "string" && !k.startsWith("$")) out[k] = v;
  return out;
}
