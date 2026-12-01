import { z } from "zod";

/** Shared by the host actions and their forms. Form fields arrive as strings, hence coerce. */
export const createSessionSchema = z.object({
  title: z.string().trim().min(1, "Give the table a name").max(80, "80 characters at most"),
  mu0: z.coerce.number().min(-50).max(50),
  p0: z.coerce.number().gt(0, "p₀ must be between 0 and 1").lt(1, "p₀ must be between 0 and 1"),
  alpha: z.coerce.number().min(0.001, "α between 0.001 and 0.2").max(0.2, "α between 0.001 and 0.2"),
  conf: z.coerce.number().min(0.8, "Confidence between 80% and 99.9%").max(0.999, "Confidence between 80% and 99.9%"),
});
export type CreateSessionInput = z.infer<typeof createSessionSchema>;

export const hostLoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
});

export type FormState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[] | undefined> }
  | { status: "sent"; email: string };
