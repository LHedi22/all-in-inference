/**
 * The five study spots (same for every player). Edit here, then run `pnpm equity`.
 * All post-flop, heads-up vs one opponent whose two cards are completely random: they go all-in
 * whatever they hold (players are told this on every spot). Ties count as half a win.
 * `pot` already includes the opponent's all-in bet and excludes the hero's call.
 * Mix: strong, weak and near-50% hands; exactly one key spot ≥ 10 pp from its pot-odds threshold,
 * chosen so the correct action is the same under any reasonable read of the opponent.
 */
export interface SpotInput {
  label: string;
  hero: [string, string];
  board: string[];
  pot: number;
  toCall: number;
  isKeySpot: boolean;
}

export const VERSION = "v1";

export const SPOTS: SpotInput[] = [
  {
    label: "Strong: top pair, good kicker on the turn",
    hero: ["Ks", "Js"],
    board: ["Kd", "9h", "4c", "2s"],
    pot: 100,
    toCall: 50,
    isKeySpot: false,
  },
  {
    label: "Near 50%: 9-high flush draw, no pair, ace of the suit on board",
    hero: ["9h", "8h"],
    board: ["Ah", "6h", "2c"],
    pot: 100,
    toCall: 100,
    isKeySpot: false,
  },
  {
    label: "Weak: low unpaired cards, no draw, under K-Q on the turn",
    hero: ["7d", "6d"],
    board: ["Kc", "Qs", "2h", "9c"],
    pot: 100,
    toCall: 100,
    isKeySpot: false,
  },
  {
    label: "KEY: flush + open-ended straight draw on the turn, cheap price",
    hero: ["Qh", "Jh"],
    board: ["Th", "9h", "3c", "2d"],
    pot: 150,
    toCall: 50,
    isKeySpot: true,
  },
  {
    label: "Near 50%: king-high with no pair on the turn",
    hero: ["Kh", "Qh"],
    board: ["Ac", "7d", "3s", "9c"],
    pot: 60,
    toCall: 60,
    isKeySpot: false,
  },
];
