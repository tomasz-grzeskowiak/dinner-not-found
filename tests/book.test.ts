import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clean } from "../scripts/wikitext.ts";
import { check } from "../src/card.ts";
import { makeBook } from "../src/data.ts";
import { recall, remember } from "../src/memory.ts";
import { indexForm } from "../src/words.ts";
import { broken, good } from "../trial/wild/cards.ts";
import { suggest } from "../src/suggest.ts";

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const book = makeBook(read("public/data/ingredients.json"), read("public/data/index.json"));
const names = (text: string) => book.parser.parse(text).found.map((f) => f.name);
const ids = (...n: string[]) => n.map((x) => book.search.idOf(x)!);
const recipes = Array.from({ length: Math.ceil(book.entries.length / book.chunk) }, (_, i) => read(`public/data/recipes/${i}.json`)).flat();
const line = (text: string) => recipes.flatMap((r: any) => r.lines).find((l: any) => l.text === text)?.any.map((i: number) => book.items[i].name);

describe("reading a sentence", () => {
  for (const set of ["sentences", "hard", "fresh"]) it(`reads every sentence of the ${set} set`, () => {
    for (const s of read(`trial/${set}.json`)) {
      const got = names(s.text);
      expect(s.expected.filter((e: string[]) => !e.some((n) => got.includes(n))), s.text).toEqual([]);
      expect(got.filter((n) => !s.expected.some((e: string[]) => e.includes(n))), s.text).toEqual([]);
    }
  });
  it("leaves out what you do not have", () => {
    expect(names("eggs but no milk")).toEqual(["Egg"]);
    expect(names("ryż, ziemniaków brak")).toEqual(["Rice"]);
  });
  it("finds no food where there is none", () => { for (const t of ["", "my fridge is empty", "lodówka jest pusta", "Tom went to the station by train"]) expect(names(t), t).toEqual([]); });
  it("names the words it does not know", () => expect(book.parser.parse("eggs and unobtainium").unknown).toEqual(["unobtainium"]));
});

describe("suggestions", () => {
  const words = (t: string) => suggest(book, t, []).map((s) => book.items[s.id].name);
  it("completes the last ingredient, also in Polish and without accents", () => {
    expect(words("eggs, cour")).toContain("Zucchini");
    expect(words("jajka, smiet")).toContain("Sour Cream");
    expect(words("eggs, sour cr")[0]).toBe("Sour Cream");
  });
  it("stays quiet after a comma", () => expect(words("eggs, ")).toEqual([]));
});

describe("search", () => {
  it("never lists a recipe without one of your ingredients, or with more than three things missing", () => {
    const have = ids("Egg", "Zucchini", "Feta Cheese"), r = book.search.find(have, "dinner");
    expect(r.length).toBeGreaterThan(10);
    for (const m of r) { expect(m.used.some((u) => have.includes(u))).toBe(true); expect(m.missing.length).toBeLessThanOrEqual(3); expect(m.entry.kind).toBe("dinner"); }
  });
  it("finds crêpes for eggs, milk, flour and butter, with nothing missing", () => {
    const r = book.search.find(ids("Egg", "Milk", "Flour", "Butter"), "dinner"), crepes = r.find((m) => m.entry.title.startsWith("Crêpes"))!;
    expect(crepes.missing).toEqual([]);
    expect(r.filter((m) => m.entry.title.startsWith("Crêpes ")).length).toBe(1); // versions are one line
  });
  it("says which ingredient would help when nothing matches", () => {
    const alone = book.items.map((_, i) => i).filter((i) => book.items[i].used > 20 && !book.search.isStaple(i) && !book.search.find([i], "dinner").length);
    expect(alone.length).toBeGreaterThan(0);
    for (const i of alone) {
      const help = book.search.unlock([i], "dinner");
      for (const u of help) { expect(u.recipes, book.items[i].name).toBeGreaterThan(0); expect(u.ids.length).toBeLessThanOrEqual(3); }
    }
  });
  it("gives every ingredient its dishes when there are any within reach", () => {
    const have = ids("Egg", "Butter", "Pineapple");
    expect(book.search.find(have, "dinner").some((m) => m.used.includes(have[2]))).toBe(true);
  });
  it("does not lose the flour in \"flour seasoned with salt and pepper\"", () => {
    const pane = book.byId.get("kashkaval-pane")!;
    expect(book.search.missingFor(pane, ids("Cheese", "Egg", "Bread Crumbs")).flat().map((i) => book.items[i].name)).toEqual(["Flour"]);
  });
  it("offers nothing for an empty fridge", () => expect(book.search.find([])).toEqual([]));
});

describe("recipes", () => {
  it("every recipe has ingredients, steps, a source and no leftover markup", () => {
    expect(recipes.length).toBe(book.entries.length);
    for (const r of recipes) {
      expect(r.lines.length && r.steps.length && r.url.startsWith("https://"), r.title).toBeTruthy();
      expect([r.title, r.sub, r.intro, r.time, r.serves, ...r.lines.map((l: any) => l.text), ...r.steps.flatMap((s: any) => [s.title, ...s.list]), ...r.notes].join("\n"), r.title).not.toMatch(/\[\[|\]\]|\{\{|\}\}|<\/?\w+>|'{3}|Category:/);
    }
  });
  it("reads tricky ingredient lines", () => {
    expect(line("2 quarts (2 L) water")).toEqual(["Water"]);
    expect(line("2 cloves of garlic, minced")).toEqual(["Garlic"]);
    expect(line("Spaetzle, boiled in salted water")).toEqual([]);
  });
  it("turns wiki markup into text", () => {
    expect(clean("Bake at {{convert|350|°F|°C}} with [[Cookbook:Egg|eggs]]<ref>x</ref>.")).toBe("Bake at 350 °F (177 °C) with eggs.");
  });
});

describe("the words you typed", () => {
  it("shows Polish words in their dictionary form and leaves English alone", () => {
    const shown = (text: string) => book.parser.parse(text).found.map((f) => indexForm(f.text, book.items[book.search.idOf(f.name)!]));
    expect(shown("pół cukini, resztę ryżu, trochę mleka i masła, szklanka mąki")).toEqual(["cukinia", "ryż", "mleko", "masło", "mąka"]);
    expect(shown("jajka, kurczaka, 2 cebule")).toEqual(["jajko", "kurczak", "cebula"]);
    expect(shown("eggs, half a courgette, tomatoes")).toEqual(["eggs", "courgette", "tomatoes"]);
  });
});

describe("the last fridge", () => {
  const box = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  const fridge = { have: ids("Egg", "Zucchini"), said: { [ids("Zucchini")[0]]: "courgette" } };
  it("comes back with the words you used, and goes away when emptied", () => {
    const store = box();
    remember(book, fridge, store);
    expect(recall(book, store)).toEqual(fridge);
    remember(book, { have: [], said: {} }, store);
    expect(store.m.size).toBe(0);
  });
  it("survives broken, old or blocked storage", () => {
    const none = { have: [], said: {} }, no = () => { throw new Error("blocked"); };
    for (const text of ["{", "null", "5", '[["no-such-food",""]]']) expect(recall(book, { getItem: () => text }), text).toEqual(none);
    expect(recall(book, { getItem: no })).toEqual(none);
    expect(() => remember(book, fridge, { setItem: no, removeItem: no })).not.toThrow();
  });
});

describe("the check of the wild card", () => {
  const amounts = read("public/data/amounts.json");
  it("lets good cards through", () => { for (const { fridge, card } of good) expect(check(card, fridge, book, amounts), card.title).toEqual([]); });
  it("catches every planted mistake", () => { for (const { what, fridge, card } of broken) expect(check(card, fridge, book, amounts).length, what).toBeGreaterThan(0); });
});
