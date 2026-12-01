import { Chip, DecoDivider, NeonMarquee, PlayingCard } from "@/components/casino";
import { Bokeh } from "@/components/casino/bokeh";
import { JoinForm } from "./join-form";

export default function Lobby() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-8 px-4 py-10">
      <Bokeh />
      <NeonMarquee subtitle="The probability table" />

      {/* A strip of table under the lamp: felt, gold inlay, mahogany rail. */}
      <div
        aria-hidden
        className="w-full max-w-md rounded-[50%] bg-[linear-gradient(180deg,#5a3020,var(--mahogany)_45%,#24120b)] p-2 shadow-[0_14px_40px_rgb(0_0_0/0.7)]"
      >
        <div className="rounded-[50%] p-[2px] ring-1 ring-gold/80">
          <div className="felt flex items-center justify-center gap-3 rounded-[50%] py-5 shadow-[inset_0_0_30px_rgb(0_0_0/0.55)]">
            <Chip color="black" size={34} className="-rotate-12" />
            <PlayingCard card="Ah" size="md" className="-rotate-6" />
            <PlayingCard card="Kh" size="md" className="rotate-6" />
            <Chip color="red" size={34} className="rotate-12" />
          </div>
        </div>
      </div>

      <p className="font-display text-center text-2xl tracking-[0.08em] text-ivory uppercase sm:text-3xl">
        Do you know your odds?
      </p>

      <DecoDivider className="w-full max-w-sm" />

      <JoinForm />

      <p className="text-smoke max-w-sm text-center text-sm">
        Five poker hands. Guess your chance of winning, then call or fold. Your answers feed a live
        statistics study.
      </p>
      <p className="text-smoke text-center text-xs tracking-[0.12em] uppercase">
        Points only — no real money.
      </p>
    </main>
  );
}
