import { describe, expect, it } from "vitest";
import { cardToString, fullDeck, parseCard, parseCards, rankOf, suitOf } from "@/lib/poker";

describe("cards", () => {
  it("parses rank + suit strings", () => {
    const ah = parseCard("Ah");
    expect(rankOf(ah)).toBe(12);
    expect(suitOf(ah)).toBe(2);
    expect(rankOf(parseCard("2c"))).toBe(0);
    expect(rankOf(parseCard("Td"))).toBe(8);
  });

  it("round-trips every card in the deck", () => {
    const deck = fullDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck).size).toBe(52);
    for (const c of deck) expect(parseCard(cardToString(c))).toBe(c);
  });

  it("rejects malformed cards", () => {
    for (const bad of ["", "A", "1h", "Ax", "10h", "ah ", "AH"]) {
      expect(() => parseCard(bad), bad).toThrow();
    }
  });

  it("rejects duplicate cards", () => {
    expect(() => parseCards(["Ah", "Kd", "Ah"])).toThrow(/duplicate/i);
  });
});
