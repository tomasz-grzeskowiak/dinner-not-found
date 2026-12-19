// The saved wild cards, and which of them suits a fridge best.
import { readCard, type Amounts, type Card } from "./card.ts";
import type { Book } from "./data.ts";

export type Polish = { title: string; lines: string[]; steps: string[] };
export type Saved = { card: Card; fridge: string[]; dealt: string; pl?: Polish };
export type RawCards = { dealt: string; chrome: number; cards: { fridge: string[]; text: string; pl?: Polish }[] };
export type Deck = { cards: Saved[]; amounts: Amounts };

export const makeDeck = (raw: RawCards, amounts: Amounts, book: Book): Deck => ({ amounts, cards: raw.cards.map((c) => ({ card: readCard(c.text, c.fridge, book), fridge: c.fridge, dealt: raw.dealt, pl: c.pl })) });

/** What you have of a card, and what you would have to buy. */
export function compare(card: Card, have: number[], book: Book) {
  const ids = card.ingredients.map((x) => book.search.idOf(x.name)).filter((i): i is number => i !== undefined && !book.search.isStaple(i));
  const own = (i: number) => book.search.covers(i, have) !== undefined;
  return { used: ids.filter(own), missing: ids.filter((i) => !own(i)) };
}

/** Saved cards that use something of yours, best first. Two missing things at most, as a rule, like in the index. */
export function suited(deck: Deck, have: number[], book: Book): Saved[] {
  const all = deck.cards.map((c) => ({ c, ...compare(c.card, have, book) })).filter((x) => x.used.length).sort((a, b) => b.used.length - 0.8 * b.missing.length - (a.used.length - 0.8 * a.missing.length));
  const near = all.filter((x) => x.missing.length <= 2);
  return (near.length ? near : all.slice(0, 1)).map((x) => x.c);
}
