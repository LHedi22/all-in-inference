"use client";

import "./globals.css";

/** Last resort when the root layout itself fails: no fonts or providers, just the casino colours. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="bg-casino-floor flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center text-ivory">
        <p className="text-3xl tracking-[0.2em] text-gold">MISDEAL</p>
        <h1 className="text-xl">The card room hit a snag.</h1>
        <p className="text-smoke max-w-md">Reload the page. If it keeps happening, the host can switch the board to the offline rehearsal data.</p>
        <button
          type="button"
          onClick={reset}
          className="rounded-full border-2 border-gold bg-gold px-6 py-3 font-semibold tracking-[0.1em] text-night uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-soft"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
