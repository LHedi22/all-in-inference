"use client";

import Link from "next/link";
import { useEffect } from "react";
import { HouseMessage } from "@/components/casino";
import { Button, buttonVariants } from "@/components/ui/button";

/** Any unexpected error inside a page: casino-styled, with a retry and a way back. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <HouseMessage sign="MISDEAL" title="The dealer dropped a card">
      <p>
        Something went wrong on this page. Answers are only sent when you finish the fifth hand, so nothing
        half-finished was recorded. Deal again to start over.
      </p>
      {error.digest ? <p className="text-smoke font-mono text-sm">Reference: {error.digest}</p> : null}
      <div className="flex w-full flex-col gap-3">
        <Button size="lg" className="w-full" onClick={reset}>
          Deal again
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Back to the lobby
        </Link>
      </div>
    </HouseMessage>
  );
}
