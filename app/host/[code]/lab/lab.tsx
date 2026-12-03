"use client";

import Link from "next/link";
import { NeonMarquee } from "@/components/casino";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CoverageTab } from "./coverage-tab";
import { FalseAlarmsTab } from "./false-alarms-tab";
import { HouseOddsTab } from "./house-odds-tab";

export interface LabSpot {
  index: number;
  hero: string[];
  board: string[];
  trueEquity: number;
}

export interface LabProps {
  code: string;
  title: string;
  /** Unflagged mean estimation errors of this table's players (pp). */
  classErrors: number[];
  mu0: number;
  alpha: number;
  conf: number;
  spots: LabSpot[];
}

const DOORS = [
  { value: "coverage", numeral: "I", label: "Coverage", sub: "Why 95% confident?" },
  { value: "false-alarms", numeral: "II", label: "False Alarms", sub: "Type I error" },
  { value: "house-odds", numeral: "III", label: "The House Odds", sub: "Monte Carlo equity" },
] as const;

/** "The Back Room": three card-room doors where the house checks the math. */
export function Lab({ code, title, classErrors, mu0, alpha, conf, spots }: LabProps) {
  return (
    <div className="bg-back-room flex w-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-6">
        <header className="flex flex-col items-center gap-4 lg:flex-row lg:justify-between">
          <NeonMarquee as="h1" text="THE BACK ROOM" size="md" subtitle={title} />
          <div className="flex flex-col items-center gap-2 lg:items-end">
            <p className="text-smoke text-center text-base lg:text-right">Where the house checks the math.</p>
            <Link href={`/host/${code}`} className={buttonVariants({ variant: "outline" })}>
              ← Pit Boss Board
            </Link>
          </div>
        </header>

        <Tabs defaultValue="coverage" className="mt-4 gap-0">
          <TabsList className="h-auto w-full items-end justify-center gap-1.5 border-b-2 border-gold/70 sm:gap-4">
            {DOORS.map((d) => (
              <TabsTrigger
                key={d.value}
                value={d.value}
                className="h-auto min-w-0 max-w-56 flex-1 flex-col gap-0.5 rounded-t-[3rem] border-2 border-b-0 px-2 pt-4 pb-3 text-center whitespace-normal sm:px-6"
              >
                <span aria-hidden className="font-mono text-xs text-gold-soft/80">
                  {d.numeral}
                </span>
                <span className="text-xs sm:text-base">{d.label}</span>
                <span className="hidden font-sans text-xs tracking-normal normal-case sm:block">{d.sub}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          {/* keepMounted: switching doors keeps each room's last run on the table */}
          <TabsContent value="coverage" keepMounted className="pt-6">
            <CoverageTab classErrors={classErrors} conf={conf} />
          </TabsContent>
          <TabsContent value="false-alarms" keepMounted className="pt-6">
            <FalseAlarmsTab mu0={mu0} alpha={alpha} />
          </TabsContent>
          <TabsContent value="house-odds" keepMounted className="pt-6">
            <HouseOddsTab spots={spots} conf={conf} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
