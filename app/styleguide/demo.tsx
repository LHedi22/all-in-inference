"use client";

import { useState } from "react";
import {
  ActionButtons,
  AllInBadge,
  Chip,
  ChipSlider,
  ChipStack,
  DealerButton,
  DecoDivider,
  DecoHeading,
  DecoPanel,
  FeltTable,
  HandProgress,
  NeonMarquee,
  PlayingCard,
  RouletteLoader,
  Scoreboard,
  SoundToggle,
  VerdictStamp,
} from "@/components/casino";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import { formatP, formatPP } from "@/lib/stats";

const SWATCHES = [
  ["felt", "#0B5D3B"],
  ["felt-deep", "#06402A"],
  ["night", "#0A0A0F"],
  ["velvet", "#5B0F1A"],
  ["mahogany", "#3B1F14"],
  ["gold", "#D4AF37"],
  ["gold-soft", "#F1D98A"],
  ["ivory", "#F5F0E1"],
  ["smoke", "#A39E93"],
  ["neon-red", "#FF3B5C"],
  ["neon-teal", "#2EE6D6"],
  ["chip-red", "#C8102E"],
  ["chip-blue", "#1F4FB4"],
  ["chip-black", "#1A1A1A"],
  ["chip-purple", "#6A2C91"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <DecoPanel title={title} className="w-full">
      <div className="flex flex-wrap items-center justify-center gap-6">{children}</div>
    </DecoPanel>
  );
}

export function StyleguideDemo() {
  const [estimate, setEstimate] = useState(42);
  const [faceDown, setFaceDown] = useState(false);
  const [deal, setDeal] = useState(0);
  const [reject, setReject] = useState<boolean | null>(true);
  const [step, setStep] = useState(1);
  const [n, setN] = useState(37);
  const [lastAction, setLastAction] = useState<string>("—");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 px-4 py-10">
      <div className="flex w-full items-center justify-between">
        <DecoHeading className="text-2xl sm:text-3xl">Styleguide</DecoHeading>
        <SoundToggle />
      </div>

      <Section title="Neon marquee">
        <NeonMarquee subtitle="The probability table" />
        <NeonMarquee text="PIT BOSS BOARD" size="md" />
      </Section>

      <Section title="Colour tokens">
        <div className="grid w-full grid-cols-3 gap-3 sm:grid-cols-5">
          {SWATCHES.map(([name, hex]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <span
                className="h-12 w-full rounded border border-gold/40"
                style={{ background: `var(--${name})` }}
              />
              <span className="font-mono text-xs text-ivory">{name}</span>
              <span className="font-mono text-smoke text-xs">{hex}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <div className="flex w-full flex-col gap-3">
          <DecoHeading className="text-3xl">Display — Cinzel</DecoHeading>
          <p className="font-neon text-3xl text-neon-red">Neon — Monoton</p>
          <p className="text-base">Body — Inter, ivory on night, 16px minimum on mobile.</p>
          <p className="text-smoke">Secondary text — smoke.</p>
          <p className="font-mono tabular text-2xl">
            Numbers — JetBrains Mono: {formatPP(4.237)} · p = {formatP(0.00312)}
          </p>
          <DecoDivider />
        </div>
      </Section>

      <Section title="Playing cards">
        {(["Ah", "Kh", "Td", "7c", "Qs"] as const).map((c, i) => (
          <PlayingCard key={`${c}-${deal}`} card={c} faceDown={faceDown} deal dealDelay={i * 0.08} />
        ))}
        <PlayingCard size="lg" card="As" faceDown={faceDown} />
        <PlayingCard size="sm" />
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => setFaceDown((v) => !v)}>
            Flip
          </Button>
          <Button variant="outline" onClick={() => setDeal((d) => d + 1)}>
            Deal again
          </Button>
        </div>
      </Section>

      <Section title="Chips">
        <Chip color="red" label={5} />
        <Chip color="blue" label={10} />
        <Chip color="black" label={100} />
        <Chip color="purple" label={500} />
        <Chip color="gold" label={1000} size={48} />
        <ChipStack count={3} color="red" label="Stack of 3 chips" />
        <ChipStack count={8} color="black" label="Stack of 8 chips" />
        <ChipStack count={12} color="purple" label="Stack of 12 chips" />
      </Section>

      <Section title="Felt table">
        <FeltTable
          opponent={
            <>
              <AllInBadge />
              <div className="flex gap-1">
                <PlayingCard size="sm" />
                <PlayingCard size="sm" />
              </div>
            </>
          }
          board={["Qh", "7c", "2h"].map((c) => (
            <PlayingCard key={c} card={c} />
          ))}
          pot={
            <div className="flex items-center gap-2">
              <ChipStack count={5} color="black" size={28} />
              <span className="font-mono tabular rounded-full bg-black/50 px-3 py-1 text-sm text-ivory">
                Pot 150 pts
              </span>
            </div>
          }
          hero={["Ah", "Kh"].map((c) => (
            <PlayingCard key={c} card={c} size="lg" />
          ))}
        />
      </Section>

      <Section title="Chip slider + actions">
        <div className="flex w-full max-w-md flex-col gap-6">
          <ChipSlider value={estimate} onChange={setEstimate} />
          <ActionButtons
            hint="Pot odds 33.3% — call 50 to win 150"
            onCall={() => setLastAction("CALL")}
            onFold={() => setLastAction("FOLD")}
          />
          <p className="text-smoke text-center text-sm" aria-live="polite">
            Last action: <span className="font-mono text-ivory">{lastAction}</span>
          </p>
          <ActionButtons disabled onCall={() => {}} onFold={() => {}} hint="Disabled state" />
        </div>
      </Section>

      <Section title="Dealer button + progress">
        <DealerButton />
        <DealerButton size={56} />
        <HandProgress current={step} />
        <Button variant="outline" onClick={() => setStep((s) => (s + 1) % 6)}>
          Next hand
        </Button>
      </Section>

      <Section title="Scoreboard">
        <Scoreboard
          tiles={[
            { label: "n", value: String(n) },
            { label: "x̄", value: formatPP(n / 9) },
            { label: "t", value: (n / 13).toFixed(2) },
            { label: "p-value", value: formatP(1 / (n * n)), tone: "red" },
            { label: "p̂", value: `${(50 + (n % 30)).toFixed(1)}%`, tone: "teal" },
          ]}
        />
        <Button variant="outline" onClick={() => setN((v) => v + 1 + Math.floor(Math.random() * 9))}>
          New player
        </Button>
      </Section>

      <Section title="Verdict stamp">
        <VerdictStamp reject={reject} />
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => setReject(true)}>
            Reject
          </Button>
          <Button variant="outline" onClick={() => setReject(false)}>
            Fail to reject
          </Button>
          <Button variant="ghost" onClick={() => setReject(null)}>
            Waiting
          </Button>
        </div>
      </Section>

      <Section title="Roulette loader">
        <RouletteLoader />
        <RouletteLoader label="Shuffling…" size={40} />
      </Section>

      <Section title="Buttons (shadcn, restyled)">
        <Button>Take a seat</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Close session</Button>
        <Button variant="link">Link</Button>
        <Button disabled>Disabled</Button>
        <Button size="lg">Large</Button>
      </Section>

      <Section title="Tabs · toggle · dialog">
        <Tabs defaultValue="coverage" className="w-full max-w-xl">
          <TabsList className="w-full overflow-x-auto">
            <TabsTrigger value="coverage">Coverage</TabsTrigger>
            <TabsTrigger value="alarms">False alarms</TabsTrigger>
            <TabsTrigger value="odds">House odds</TabsTrigger>
          </TabsList>
          <TabsContent value="coverage" className="p-4 text-ivory">
            100 intervals, about 95 should capture μ.
          </TabsContent>
          <TabsContent value="alarms" className="p-4 text-ivory">
            Calibrated players, about 5% false alarms.
          </TabsContent>
          <TabsContent value="odds" className="p-4 text-ivory">
            Monte Carlo converging to the exact equity.
          </TabsContent>
        </Tabs>
        <Toggle aria-label="Include flagged rows">Include flagged</Toggle>
        <Dialog>
          <DialogTrigger render={<Button variant="secondary" />}>Open dialog</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display tracking-[0.08em] text-gold uppercase">
                Close the table?
              </DialogTitle>
              <DialogDescription className="text-ivory/85">
                No new answers will be accepted. The sample size is frozen for the slides.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="destructive">Close session</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Section>

      <p className="text-smoke text-center text-xs tracking-[0.12em] uppercase">
        Points only — no real money.
      </p>
    </main>
  );
}
