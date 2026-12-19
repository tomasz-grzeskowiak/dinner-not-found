import { Parser, type Ingredient } from "./parse.ts";
import { makeDeck, type Deck } from "./wild.ts";
import { readIndex, Search, type Entry } from "./search.ts";

export type Recipe = {
  id: string; title: string; sub: string; intro: string; serves: string; time: string; url: string; source: "wikibooks" | "public-domain"; by?: string;
  lines: { text: string; any: number[]; all: boolean; optional: boolean; group?: string }[];
  steps: { title: string; list: string[] }[]; notes: string[];
};
export type Book = { items: Ingredient[]; labels: string[]; entries: Entry[]; byId: Map<string, Entry>; parser: Parser; search: Search; chunk: number };
type RawItems = { items: [string, number, string[], string[], string][]; standsIn: Record<string, string[]> };

export function makeBook(raw: RawItems, index: { chunk: number; recipes: Parameters<typeof readIndex>[0] }): Book {
  const items = raw.items.map(([name, used, en, pl]) => ({ name, used, en, pl })), entries = readIndex(index.recipes);
  return { items, labels: raw.items.map((x) => x[4]), entries, byId: new Map(entries.map((e) => [e.id, e])), parser: new Parser(items), search: new Search(entries, items, raw.standsIn), chunk: index.chunk };
}

const get = async (path: string) => {
  const r = await fetch(import.meta.env.BASE_URL + "data/" + path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
};
export const loadBook = async () => makeBook(...(await Promise.all([get("ingredients.json"), get("index.json")]) as [RawItems, any]));

let deck: Promise<Deck> | undefined;
export const loadDeck = (book: Book) => (deck ??= Promise.all([get("cards.json"), get("amounts.json")]).then(([c, a]) => makeDeck(c, a, book)).catch((e) => { deck = undefined; throw e; }));

const chunks = new Map<number, Promise<Recipe[]>>();
export async function loadRecipe(book: Book, e: Entry): Promise<Recipe> {
  const n = Math.floor(e.n / book.chunk);
  if (!chunks.has(n)) chunks.set(n, get(`recipes/${n}.json`).catch((err) => { chunks.delete(n); throw err; }));
  return (await chunks.get(n)!)[e.n % book.chunk];
}
