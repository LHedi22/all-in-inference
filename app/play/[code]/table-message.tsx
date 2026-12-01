import Link from "next/link";
import { JoinForm } from "@/app/join-form";
import { DecoPanel, NeonMarquee } from "@/components/casino";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Kind = "invalid" | "closed" | "unavailable";

const COPY: Record<Kind, { sign: string; title: string; body: string }> = {
  invalid: {
    sign: "NO SUCH TABLE",
    title: "Check the code",
    body: "There's no table with that code. Look at the big screen and type the code again.",
  },
  closed: {
    sign: "TABLE CLOSED",
    title: "No more hands tonight",
    body: "The host has closed this table, so it isn't taking new players. Thanks for stopping by — watch the big screen for the results.",
  },
  unavailable: {
    sign: "BACK SOON",
    title: "The table isn't ready",
    body: "We couldn't reach the card room just now. Wait a moment and reload this page.",
  },
};

/** Full-screen casino message for invalid codes, closed tables and backend outages. */
export function TableMessage({ kind, code }: { kind: Kind; code?: string }) {
  const c = COPY[kind];
  return (
    <div className="flex w-full flex-col items-center gap-8">
      <NeonMarquee as="p" text={c.sign} size="md" />
      <DecoPanel title={c.title} className="w-full max-w-md">
        <div className="flex flex-col items-center gap-5 text-center">
          <h1 className="sr-only">{c.title}</h1>
          <p className="text-ivory">
            {c.body}
            {kind === "invalid" && code ? (
              <>
                {" "}
                You entered <span className="font-mono text-gold-soft">{code}</span>.
              </>
            ) : null}
          </p>
          {kind === "invalid" ? (
            <JoinForm />
          ) : (
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
            >
              Back to the lobby
            </Link>
          )}
        </div>
      </DecoPanel>
    </div>
  );
}
