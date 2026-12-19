// Suggestions while typing, for the last thing in the box.
import type { Book } from "./data.ts";
import { lang } from "./i18n.ts";
import { plain } from "./words.ts";

export type Suggestion = { id: number; word: string; from: number };

export function suggest(book: Book, text: string, taken: number[], max = 6): Suggestion[] {
  const start = Math.max(...[",", ";", ".", "\n"].map((c) => text.lastIndexOf(c))) + 1;
  const words = [...text.slice(start).matchAll(/\S+/g)].map((m) => start + m.index);
  for (const from of words.slice(-3)) { // "sour cr" first, then "cr"
    const part = plain(text.slice(from));
    if (part.trim().length < 2) continue;
    const out: (Suggestion & { exact: number })[] = [];
    book.items.forEach((item, id) => {
      if (!item.used || taken.includes(id)) return;
      const fits = (words: string[]) => words.filter((w) => plain(w).startsWith(part)).sort((a, b) => a.length - b.length);
      const hits = lang === "pl" ? [...fits(item.pl), ...fits(item.en)] : fits([...item.en, ...item.pl]);
      if (hits[0]) out.push({ id, word: hits[0], from, exact: plain(hits[0]) === part.trim() ? 1 : 0 });
    });
    if (out.length) return out.sort((a, b) => b.exact - a.exact || book.items[b.id].used - book.items[a.id].used).slice(0, max).map(({ id, word, from }) => ({ id, word, from }));
  }
  return [];
}
