"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NeonMarquee } from "@/components/casino";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { CoverageTab } from "./coverage-tab";
import { FalseAlarmsTab } from "./false-alarms-tab";
import { HouseOddsTab } from "./house-odds-tab";
import { LabBig } from "./lab-ui";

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

type Door = "coverage" | "false-alarms" | "house-odds";

const DOORS: { value: Door; numeral: string; label: string; sub: string }[] = [
  { value: "coverage", numeral: "I", label: "Coverage", sub: "Why 95% confident?" },
  { value: "false-alarms", numeral: "II", label: "False Alarms", sub: "Type I error" },
  { value: "house-odds", numeral: "III", label: "The House Odds", sub: "Monte Carlo equity" },
];

/** "The Back Room": three card-room doors where the house checks the math. */
export function Lab({ code, title, classErrors, mu0, alpha, conf, spots }: LabProps) {
  const [door, setDoor] = useState<Door>("coverage");
  // A room starts computing the first time its door is opened (no three workers at once on load).
  const [opened, setOpened] = useState<Set<Door>>(() => new Set<Door>(["coverage"]));
  const [projector, setProjector] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Projector mode follows the browser's full-screen state (Esc exits both), like the board.
  useEffect(() => {
    const onChange = () => setProjector(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleProjector() {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setProjector(false);
    } else {
      setProjector(true);
      await rootRef.current?.requestFullscreen?.().catch(() => {});
    }
  }

  function openDoor(value: unknown) {
    const d = value as Door;
    setDoor(d);
    setOpened((s) => (s.has(d) ? s : new Set(s).add(d)));
  }

  return (
    <LabBig.Provider value={projector}>
      <div ref={rootRef} className="bg-back-room flex w-full flex-1 flex-col overflow-y-auto">
        <div className={cn("mx-auto flex w-full flex-col gap-6 px-4 py-6", projector ? "max-w-none px-8" : "max-w-[1400px]")}>
          <header className="flex flex-col items-center gap-4 pb-2 lg:flex-row lg:items-start lg:justify-between lg:pb-6">
            <NeonMarquee as="h1" text="THE BACK ROOM" size="md" subtitle={title} />
            <div className="flex flex-col items-center gap-3 lg:items-end">
              <p className={cn("text-smoke text-center lg:text-right", projector ? "text-2xl" : "text-base")}>
                Where the house checks the math.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={toggleProjector}>
                  {projector ? "Exit projector" : "Projector mode"}
                </Button>
                <Link href={`/host/${code}`} className={buttonVariants({ variant: "outline" })}>
                  <span aria-hidden>←</span> Pit Boss Board
                </Link>
              </div>
            </div>
          </header>

          <Tabs value={door} onValueChange={openDoor} className="mt-8 gap-0 lg:mt-10">
            <TabsList className="h-auto w-full items-end justify-center gap-1.5 border-b-2 border-gold/70 sm:gap-4">
              {DOORS.map((d) => (
                <TabsTrigger
                  key={d.value}
                  value={d.value}
                  className={cn(
                    "h-auto min-w-0 flex-1 flex-col gap-0.5 rounded-t-[3rem] border-2 border-b-0 px-2 pt-4 pb-3 text-center whitespace-normal sm:px-6",
                    // a thin inner arch, like a door frame
                    "before:pointer-events-none before:absolute before:inset-1.5 before:bottom-0 before:rounded-t-[2.6rem] before:border before:border-b-0 before:border-gold/25",
                    projector ? "max-w-96" : "max-w-56",
                  )}
                >
                  <span aria-hidden className={cn("font-mono text-gold-soft/80", projector ? "text-lg" : "text-xs")}>
                    {d.numeral}
                  </span>
                  <span className={projector ? "text-2xl" : "text-xs sm:text-base"}>{d.label}</span>
                  <span className={cn("hidden font-sans tracking-normal normal-case sm:block", projector ? "text-lg" : "text-sm")}>
                    {d.sub}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
            {/* keepMounted: switching doors keeps each room's last run on the table */}
            <TabsContent value="coverage" keepMounted className="pt-6">
              <CoverageTab classErrors={classErrors} conf={conf} enabled={opened.has("coverage")} />
            </TabsContent>
            <TabsContent value="false-alarms" keepMounted className="pt-6">
              <FalseAlarmsTab mu0={mu0} alpha={alpha} enabled={opened.has("false-alarms")} />
            </TabsContent>
            <TabsContent value="house-odds" keepMounted className="pt-6">
              <HouseOddsTab spots={spots} conf={conf} enabled={opened.has("house-odds")} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </LabBig.Provider>
  );
}
