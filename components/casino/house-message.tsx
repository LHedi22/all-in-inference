import type { ReactNode } from "react";
import { DecoPanel } from "./deco";
import { NeonMarquee } from "./neon-marquee";

/** Full-page casino message: a neon sign, a deco panel, plain words and a way out. */
export function HouseMessage({ sign, title, children }: { sign: string; title: string; children: ReactNode }) {
  return (
    <main className="flex w-full flex-1 flex-col items-center justify-center gap-8 px-4 py-10">
      {/* the sign is the page's h1 (read as one phrase); the panel title is its h2 */}
      <NeonMarquee as="h1" text={sign} size="md" />
      <DecoPanel title={title} className="w-full max-w-md">
        <div className="flex flex-col items-center gap-5 text-center text-ivory">{children}</div>
      </DecoPanel>
    </main>
  );
}
