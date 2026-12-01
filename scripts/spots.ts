/**
 * The five study spots (same for every player). Edit here, then run `pnpm equity`.
 * All post-flop, heads-up vs one opponent holding a random hand who has gone all-in.
 * Mix: strong, weak and near-50% hands; exactly one key spot ≥ 10 pp from its pot-odds threshold.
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
    label: "Weak: low unpaired cards under three Broadway cards",
    hero: ["6s", "5s"],
    board: ["Ad", "Kc", "Qh"],
    pot: 100,
    toCall: 100,
    isKeySpot: false,
  },
  {
    label: "KEY: open-ended straight draw on the turn, cheap price",
    hero: ["Tc", "9c"],
    board: ["Jc", "8h", "2d", "3s"],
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
