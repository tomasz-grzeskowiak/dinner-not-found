// Remembers the last fridge in this browser. Nothing is sent anywhere, and the page works the same when storage is blocked.
import type { Book } from "./data.ts";
import { slug } from "./words.ts";

const KEY = "dinner-not-found:fridge";
export type Fridge = { have: number[]; said: Record<number, string> };

export function remember(book: Book, { have, said }: Fridge, store: Pick<Storage, "setItem" | "removeItem"> = localStorage) {
  try {
    if (!have.length) store.removeItem(KEY);
    else store.setItem(KEY, JSON.stringify(have.map((i) => [slug(book.items[i].name), said[i] ?? ""])));
  } catch { /* private mode or full storage: simply not remembered */ }
}

export function recall(book: Book, store: Pick<Storage, "getItem"> = localStorage): Fridge {
  const fridge: Fridge = { have: [], said: {} };
  try {
    const ids = new Map(book.items.map((x, i) => [slug(x.name), i]));
    for (const [name, word] of JSON.parse(store.getItem(KEY) ?? "[]")) {
      const i = ids.get(name);
      if (i === undefined || fridge.have.includes(i)) continue; // the book may have changed since
      fridge.have.push(i);
      if (typeof word === "string" && word) fridge.said[i] = word;
    }
  } catch { return { have: [], said: {} }; }
  return fridge;
}
