import type { HandFile } from "../poker/hand-file";

/** What the player's browser may see of a spot: no true equity, correct action or key-spot flag. */
export interface PublicSpot {
  index: number;
  hero: [string, string];
  board: string[];
  pot: number;
  toCall: number;
}

export function publicSpots(file: HandFile): PublicSpot[] {
  return file.spots.map(({ index, hero, board, pot, toCall }) => ({
    index,
    hero: [hero[0], hero[1]],
    board: [...board],
    pot,
    toCall,
  }));
}
