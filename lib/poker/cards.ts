/**
 * A card is an integer 0–51: rank * 4 + suit.
 * rank 0–12 = 2,3,…,9,T,J,Q,K,A; suit 0–3 = c,d,h,s.
 */
export type Card = number;

export const RANKS = "23456789TJQKA";
export const SUITS = "cdhs";

export function rankOf(card: Card): number {
  return card >> 2;
}

export function suitOf(card: Card): number {
  return card & 3;
}

export function parseCard(s: string): Card {
  if (s.length !== 2) throw new Error(`Invalid card "${s}": expected rank + suit like "Ah"`);
  const r = RANKS.indexOf(s[0]);
  const su = SUITS.indexOf(s[1]);
  if (r < 0 || su < 0) throw new Error(`Invalid card "${s}"`);
  return r * 4 + su;
}

export function cardToString(card: Card): string {
  if (!Number.isInteger(card) || card < 0 || card > 51) throw new Error(`Invalid card ${card}`);
  return RANKS[rankOf(card)] + SUITS[suitOf(card)];
}

export function parseCards(xs: readonly string[]): Card[] {
  const cards = xs.map(parseCard);
  assertDistinct(cards);
  return cards;
}

export function assertDistinct(cards: readonly Card[]): void {
  if (new Set(cards).size !== cards.length) {
    throw new Error(`Duplicate card in [${cards.map(cardToString).join(", ")}]`);
  }
}

export function fullDeck(): Card[] {
  return Array.from({ length: 52 }, (_, i) => i);
}

/** Deck minus the given cards, in ascending order. */
export function remainingDeck(used: readonly Card[]): Card[] {
  const set = new Set(used);
  return fullDeck().filter((c) => !set.has(c));
}
