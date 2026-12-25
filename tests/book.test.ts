import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { clean } from "../scripts/wikitext.ts";
import { check, readCard } from "../src/card.ts";
import { inLang, makeBook } from "../src/data.ts";
import { faithful, spellOut } from "../src/faithful.ts";
import { firstLang, form, setLang, wrong } from "../src/i18n.ts";
import { recall, remember } from "../src/memory.ts";
import { indexForm, sameWord } from "../src/words.ts";
import { canTranslate, patient } from "../src/translate.ts";
import { broken, good } from "../trial/wild/cards.ts";
import { suggest } from "../src/suggest.ts";
import { deal } from "../src/live.ts";
import { compare, makeDeck, suited } from "../src/wild.ts";
import { brokenTexts, goodTexts } from "../trial/wild/texts.ts";
import { easy } from "../src/easy.ts";
import { textsOf } from "../src/texts.ts";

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

describe("the wild card", () => {
  const amounts = read("public/data/amounts.json"), raw = read("public/data/cards.json"), deck = makeDeck(raw, amounts, book);
  const judge = (text: string, fridge: string[]) => check(readCard(text, fridge, book), fridge, book, amounts);
  it("lets good plain texts through and catches the broken ones", () => {
    for (const t of goodTexts) expect(judge(t.text, t.fridge), t.what).toEqual([]);
    for (const t of brokenTexts) expect(judge(t.text, t.fridge), t.what).not.toEqual([]);
  });
  it("has only saved cards that pass the check", () => {
    expect(new Set(deck.cards.map((c) => c.card.title)).size).toBe(deck.cards.length);
    for (const c of raw.cards) expect(judge(c.text, c.fridge), c.text.slice(0, 60)).toEqual([]);
  });
  it("shows the card that suits the fridge, and says what is missing", () => {
    const have = ids("Egg", "Zucchini"), best = suited(deck, have, book)[0].card;
    expect(best.title).toContain("Frittata");
    expect(compare(best, have, book).missing.map((i) => book.items[i].name)).toEqual(["Feta Cheese"]);
    expect(suited(deck, ids("Licorice"), book)).toEqual([]);
  });

  const fake = (answers: string[]) => {
    const heard: string[] = [], state = { closed: false };
    return { heard, state, availability: async () => "available", create: async () => ({ prompt: async (t: string) => { heard.push(t); return answers[heard.length - 1]; }, destroy: () => { state.closed = true; } }) };
  };
  const ok = goodTexts[0], raw_fish = brokenTexts[0], signal = new AbortController().signal;
  it("tells the AI what was wrong and gives it one more try", async () => {
    const bad = ok.text.replace("- Garlic: 2 cloves\n", ""), ai = fake([bad, ok.text]), r = await deal(ok.fridge, book, amounts, { signal }, ai);
    expect("card" in r && r.card.title).toBe("Garlic Tomato Spaghetti");
    expect(ai.heard[1]).toContain("garlic, which is not in the ingredients");
    expect(ai.state.closed).toBe(true);
  });
  it("never shows a dish that failed twice", async () => {
    const ai = fake([raw_fish.text, raw_fish.text, ok.text]), r = await deal(raw_fish.fridge, book, amounts, { signal }, ai);
    expect(r).toEqual({ problems: ["Mackerel is never cooked after it is added."] });
    expect(ai.heard.length).toBe(2);
  });
});

describe("the Polish page", () => {
  afterEach(() => setLang("en"));
  it("the link decides first, then the last choice, then the browser", () => {
    expect(firstLang("#have=egg&lang=pl", "en", ["en-GB"])).toBe("pl");
    expect(firstLang("#have=egg", "en", ["pl-PL"])).toBe("en");
    expect(firstLang("", null, ["pl-PL", "en"])).toBe("pl");
    expect(firstLang("#lang=xx", null, ["da-DK"])).toBe("en");
  });
  it("numbers get the right word", () => {
    expect([1, 2, 5, 12, 22, 112].map((n) => form(n, "danie", "dania", "dań"))).toEqual(["danie", "dania", "dań", "dań", "dania", "dań"]);
  });
  it("ingredients have Polish names, and those names can be typed", () => {
    const pl = inLang(book, "pl");
    expect(pl.labels[book.search.idOf("Egg")!]).toBe("jajka");
    expect(book.labels[book.search.idOf("Egg")!]).toBe("eggs");
    expect(names("topinambur i szczaw")).toEqual(["Sunchoke", "Sorrel"]);
    expect(names("papryka")).toEqual(["Bell Pepper"]); // not a misspelled "paprika"
    expect(book.parser.parse("kiełbasa", "pl").found[0].name).toBe("Sausage");
  });
  it("suggestions start with Polish words", () => {
    setLang("pl");
    expect(suggest(inLang(book, "pl"), "mar", [])[0].word).toMatch(/^mar(chew|ch)/);
    expect(sameWord("jajko", "jajka")).toBe(true);
    expect(sameWord("ser", "sos")).toBe(false);
  });
  it("every saved card has a full Polish text", () => {
    for (const c of read("public/data/cards.json").cards) {
      const card = readCard(c.text, c.fridge, book);
      expect([c.pl.lines.length, c.pl.steps.length]).toEqual([card.ingredients.length, card.steps.length]);
    }
  });
  it("a broken translator means no, never a crash", async () => {
    const api = (availability: () => Promise<string>) => ({ availability, create: async () => ({ translate: async (s: string) => s }) });
    expect(await canTranslate(api(async () => "downloadable"))).toBe(true);
    expect(await canTranslate(api(async () => "unavailable"))).toBe(false);
    expect(await canTranslate(undefined)).toBe(false);
    expect(await canTranslate(api(() => { throw new Error("at once"); }))).toBe(false);
    expect(await canTranslate(api(async () => { throw new Error("later"); }))).toBe(false);
    expect(await canTranslate(api(() => new Promise(() => {})), 20)).toBe(false);
  });
  it("a translation that changes an amount is not shown", () => {
    expect(spellOut("2 tsp salt")).toBe("2 teaspoons salt");
    expect(spellOut("1 tbsp. oil")).toBe("1 tablespoon oil");
    expect(spellOut("3¾ cups flour")).toBe("3 3/4 cups flour");
    expect(spellOut("12 fl oz milk")).toBe("12 fluid ounces milk");
    expect(faithful("12 fluid ounces milk", "12 l oz mleka")).toBe(false); // a real mistake too
    for (const [en, pl] of [["2 teaspoons salt", "2 łyżeczki soli"], ["stir with a wooden spoon", "mieszaj drewnianą łyżką"], ["1,000 g flour", "1000 g mąki"], ["about 2.5 cm", "około 2,5 cm"]]) expect(faithful(en, pl), pl).toBe(true);
    // The first four are real mistakes of the translator in Chrome 159.
    for (const [en, pl] of [["2 teaspoons salt", "2 łyżki soli"], ["2 3/4 cups chicken broth", "2 szklanki bulionu z kurczaka"], ["1 dash of salt", "1 łyżka soli"], ["3/8-inch pieces", "calowe kawałki"], ["bake at 350°F", "piecz w 350°C"]]) expect(faithful(en, pl), pl).toBe(false);
  });
  it("a translation that hangs is given up, a slow download is not", async () => {
    await expect(patient(() => new Promise(() => {}), 20)).rejects.toThrow();
    const slow = patient(async (alive) => { for (let i = 0; i < 5; i++) { await new Promise((r) => setTimeout(r, 20)); alive(); } return "done"; }, 60);
    expect(await slow).toBe("done");
  });
  it("what was wrong with a blank card is said in Polish", () => {
    const name = (f: string) => inLang(book, "pl").labels[book.search.idOf(f)!];
    expect(wrong("Mackerel is never cooked after it is added.", name)).toBe("Mackerel is never cooked after it is added.");
    setLang("pl");
    expect(wrong("Mackerel is never cooked after it is added.", name)).toBe("Zostaje surowe: makrela.");
    const wild = read("trial/wild/trial2.json").results.flatMap((r: any) => r.tries.flatMap((t: any) => t.problems ?? []));
    expect(wild.filter((p: string) => wrong(p, name) === p)).toEqual([]);
  });
  it("the Polish book matches the English one, line for line", () => {
    const titles = read("public/data/pl/titles.json"), polish = Array.from({ length: Math.ceil(recipes.length / book.chunk) }, (_, i) => read(`public/data/pl/${i}.json`)).flat();
    expect([titles.length, polish.length]).toEqual([recipes.length, recipes.length]);
    recipes.forEach((r: any, i: number) => {
      expect(polish[i].length, r.title).toBe(textsOf(r).length - 2);
      expect(titles[i][0] && (!r.sub || titles[i][1]), r.title).toBeTruthy();
    });
    const lines = polish.flat().filter(Boolean);
    expect(lines.filter((t: string) => /File:|\.jpe?g\b/i.test(t))).toEqual([]);
    expect(lines.filter((t: string) => /\b(until|into|mixture)\b/.test(t)).length).toBeLessThan(20);
  });
  it("kitchen words are made plain before translating, amounts stay", () => {
    expect(easy("Refrigerate overnight.")).toMatch(/keep in the refrigerator/i);
    expect(easy("Coat chicken with olive oil.")).toBe("Cover chicken with olive oil.");
    expect(easy("1 cup shortening")).toBe("1 cup vegetable fat");
    for (const t of ["2 tsp salt", "3/4 cup heavy cream", "Bake at 350°F for 1 1/2 hours."]) expect(easy(t).match(/\d+/g)).toEqual(spellOut(t).match(/\d+/g));
  });
});
