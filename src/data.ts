import { Parser, type Ingredient } from "./parse.ts";
import { lang, type Lang } from "./i18n.ts";
import { textsOf } from "./texts.ts";
import { makeDeck, type Deck } from "./wild.ts";
import { readIndex, Search, type Entry } from "./search.ts";

export type Recipe = {
  id: string; title: string; sub: string; intro: string; serves: string; time: string; url: string; source: "wikibooks" | "public-domain"; by?: string;
  lines: { text: string; any: number[]; all: boolean; optional: boolean; group?: string }[];
  steps: { title: string; list: string[] }[]; notes: string[];
};
/** `labels` are the names in the language of the page, `names` has them in both. */
export type Book = { items: Ingredient[]; labels: string[]; names: Record<Lang, string[]>; entries: Entry[]; byId: Map<string, Entry>; parser: Parser; search: Search; chunk: number };
type RawItems = { items: [string, number, string[], string[], string, string?][]; standsIn: Record<string, string[]> };

export function makeBook(raw: RawItems, index: { chunk: number; recipes: Parameters<typeof readIndex>[0] }): Book {
  const items = raw.items.map(([name, used, en, pl]) => ({ name, used, en, pl })), entries = readIndex(index.recipes);
  const names = { en: raw.items.map((x) => x[4]), pl: raw.items.map((x) => x[5] ?? x[4]) };
  return { items, labels: names.en, names, entries, byId: new Map(entries.map((e) => [e.id, e])), parser: new Parser(items), search: new Search(entries, items, raw.standsIn), chunk: index.chunk };
}

export const inLang = (book: Book, lang: Lang): Book => ({ ...book, labels: book.names[lang] });

const get = async (path: string) => {
  const r = await fetch(import.meta.env.BASE_URL + "data/" + path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
};
export const loadBook = async () => makeBook(...(await Promise.all([get("ingredients.json"), get("index.json")]) as [RawItems, any]));

let deck: Promise<Deck> | undefined;
export const loadDeck = (book: Book) => (deck ??= Promise.all([get("cards.json"), get("amounts.json")]).then(([c, a]) => makeDeck(c, a, book)).catch((e) => { deck = undefined; throw e; }));

const files = new Map<string, Promise<any>>();
/** Each file is loaded once, and again only if it failed. */
const once = (path: string) => {
  if (!files.has(path)) files.set(path, get(path).catch((err) => { files.delete(path); throw err; }));
  return files.get(path)!;
};
export const loadRecipe = async (book: Book, e: Entry): Promise<Recipe> => (await once(`recipes/${Math.floor(e.n / book.chunk)}.json`))[e.n % book.chunk];

// The Polish texts were made in advance, see scripts/translate.ts. Without them the recipes stay in English.
export async function loadTitles(book: Book) {
  const titles: [string, string][] = await once("pl/titles.json");
  for (const e of book.entries) e.pl = { title: titles[e.n][0], sub: titles[e.n][1] };
}
export const called = (e: Entry) => (lang === "pl" && e.pl ? e.pl : e);
/** English text -> Polish text. A text that is not here stays in English. */
export async function loadPolish(book: Book, e: Entry, recipe: Recipe): Promise<Map<string, string>> {
  const list: (string | 0)[] = (await once(`pl/${Math.floor(e.n / book.chunk)}.json`))[e.n % book.chunk];
  return new Map(textsOf(recipe).slice(2).flatMap((s, i) => (list[i] ? [[s, list[i] as string] as const] : [])));
}
