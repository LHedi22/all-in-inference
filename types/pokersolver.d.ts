// Minimal typings for pokersolver (used only as a test oracle for lib/poker/evaluate).
declare module "pokersolver" {
  export class Hand {
    static solve(cards: string[]): Hand;
    static winners(hands: Hand[]): Hand[];
    name: string;
    descr: string;
    rank: number;
  }
}
