// The wild card: the form the model fills in, and the check it has to pass. The check uses no model.
import type { Book } from "./data.ts";
import { STAPLES } from "./search.ts";
import { plain } from "./words.ts";

export const UNITS = ["g", "ml", "tbsp", "tsp", "pinch", "piece", "clove", "slice"] as const;
export const HEATS = ["none", "fry", "boil", "bake", "grill"] as const;
export type Card = {
  title: string;
  ingredients: { name: string; amount: number; unit: (typeof UNITS)[number] }[];
  steps: { text: string; uses: string[]; heat: (typeof HEATS)[number]; minutes: number }[];
};
export type Amounts = Record<string, ([number, number] | null)[]>;
export const PEOPLE = 2;

/** What the model may use: the fridge, and the things every kitchen has. */
export const allowed = (fridge: string[]) => [...new Set([...fridge, "Salt", "Pepper", "Vegetable Oil", "Olive Oil", "Water"])];

export function form(fridge: string[]) {
  const name = { type: "string", enum: allowed(fridge) }, shape = (properties: object) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
  return shape({
    title: { type: "string", maxLength: 70 },
    ingredients: { type: "array", minItems: 2, maxItems: 12, items: shape({ name, amount: { type: "number" }, unit: { type: "string", enum: UNITS } }) },
    steps: { type: "array", minItems: 2, maxItems: 8, items: shape({ text: { type: "string", maxLength: 300 }, uses: { type: "array", items: name }, heat: { type: "string", enum: HEATS }, minutes: { type: "integer" } }) },
  });
}

const SIZE: Partial<Record<Card["ingredients"][0]["unit"], number>> = { g: 1, ml: 1, tbsp: 15, tsp: 5, pinch: 0.5 };
// Words that name food in general, or that the ingredient reader mistakes for food: "fry" looks like French fries, "crisp" like potato crisps.
const GENERAL = new Set(["French Fries", "Potato Chips", "Meat", "Vegetable", "Fish", "Seafood", "Herbs and Spices", "Pulses", "Grains", "Juice", "Fruit", "Dough", "Citrus", "Sweeteners", "Oil and Fat", "Nuts and Seeds", "Cooking Spray"]);
const HOT = /\b(fr(y|ies|ied|ying)|saut|boil|simmer|bak(e|es|ed|ing)|roast|grill|toast|cook|heat|warm|melt|brown|steam|poach|stew|sear|char|broil|reduce|wilt|caramelis|carameliz)/i;
const ALL_OF_IT = /\b(mixture|everything|batter|patt(y|ies)|dough|them|it|soup|stew|casserole|omelette|frittata|pancakes?|fritters?)\b/i;
// The least time on the heat, in minutes. Lower than any recipe would say: it catches raw food, it does not replace a thermometer.
const RAW: [number, string[]][] = [
  [8, ["Chicken", "Turkey", "Duck", "Goose", "Pork", "Sausage"]],
  [4, ["Beef", "Lamb and Mutton", "Veal", "Goat", "Venison", "Rabbit", "Meat", "Liver", "Bacon", "Salmon", "Cod", "Haddock", "Tilapia", "Catfish", "Fish"]],
  [2, ["Shrimp", "Scallop", "Squid", "Crab", "Lobster", "Mussel", "Clam", "Egg", "Flour", "Wheat Flour", "Cornmeal"]],
  [8, ["Rice", "Potato", "Buckwheat", "Barley"]], [6, ["Pasta", "Spaghetti", "Macaroni", "Linguine"]], [12, ["Lentil"]],
];
const LEAST = new Map(RAW.flatMap(([m, names]) => names.map((n) => [n, m] as const)));

const stems = (s: string) => plain(s).split(/[^a-z]+/).filter((w) => w.length > 2 && w !== "and").map((w) => w.replace(/ies$/, "y").replace(/oes$/, "o").replace(/s$/, ""));
const quote = (s: string) => (s.length > 60 ? s.slice(0, 57) + "..." : s);

/** Every problem found, in words the model can act on. An empty list means the card may be shown. */
export function check(card: Card, fridge: string[], book: Book, amounts: Amounts): string[] {
  const bad: string[] = [], may = new Set(allowed(fridge)), names = card.ingredients.map((x) => x.name), listed = new Set(names);
  if (!card.title.trim()) bad.push("The title is empty.");
  if (card.steps.length < 2) bad.push("There must be at least two steps.");
  for (const n of listed) if (!may.has(n)) bad.push(`${n} is not in the fridge.`);
  for (const n of listed) if (names.filter((x) => x === n).length > 1) bad.push(`${n} is listed twice.`);
  if (!names.some((n) => fridge.includes(n))) bad.push("The dish uses nothing from the fridge.");

  // Ingredients and steps have to tell the same story. Water and salt for boiling may stay off the list.
  const free = new Set(["Water", "Salt"]);
  for (const n of listed) if (!card.steps.some((s) => s.uses.includes(n))) bad.push(`${n} is listed but no step uses it.`);
  for (const n of new Set(card.steps.flatMap((s) => s.uses))) if (!listed.has(n) && !free.has(n)) bad.push(`A step uses ${n}, but it is not in the ingredients.`);
  const words = [...listed, ...free].map((n) => new Set([n, ...(book.items[book.search.idOf(n) ?? -1]?.en ?? [])].flatMap(stems)));
  const stranger = (text: string) => book.parser.read(text, "en", true).found.filter((f) => !GENERAL.has(f.name) && !listed.has(f.name) && !free.has(f.name) && !words.some((w) => stems(f.text).every((x) => w.has(x))));
  for (const f of stranger(card.title)) bad.push(`The title names ${f.text}, which is not in the ingredients.`);
  for (const s of card.steps) for (const f of stranger(s.text)) bad.push(`The step "${quote(s.text)}" names ${f.text}, which is not in the ingredients.`);

  for (const { name, amount, unit } of card.ingredients) {
    const known = amounts[name] ?? [null, null], size = SIZE[unit];
    const range = size ? known[0] ?? [0.05, 500] : known[1] ?? [0.05, 4], each = (amount * (size ?? 1)) / PEOPLE;
    if (!(amount > 0)) bad.push(`The amount of ${name} is missing.`);
    else if (name !== "Water" && each > range[1]) bad.push(`${amount} ${unit} of ${name} is too much for ${PEOPLE} people.`);
    else if (name !== "Water" && each < range[0] && !STAPLES.includes(name)) bad.push(`${amount} ${unit} of ${name} is too little for ${PEOPLE} people.`);
  }

  for (const s of card.steps) {
    const said = [...s.text.matchAll(/(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(?:more |further )?min/gi)].map((m) => [+m[1], +(m[2] ?? m[1])]);
    if (s.text.trim().length < 8) bad.push("A step is empty.");
    if (s.minutes < 0 || s.minutes > 300) bad.push(`The step "${quote(s.text)}" takes ${s.minutes} minutes.`);
    // "4 minutes on each side" may be counted as 4 or 8.
    if (said.length) {
      const twice = /each side|per side|both sides|each way/i.test(s.text) ? 2 : 1, low = Math.min(...said.map((x) => x[0])), high = said.reduce((a, x) => a + x[1], 0) * twice;
      if (s.minutes < low || s.minutes > high) bad.push(`The step "${quote(s.text)}" names a different time than its ${s.minutes} minutes.`);
    }
    if (s.heat !== "none" && !HOT.test(s.text)) bad.push(`The step "${quote(s.text)}" is marked as ${s.heat}, but its text does not cook anything.`);
    const degrees = [...s.text.matchAll(/(\d{2,3})\s*(?:°|º|degrees)\s*(C|F)?/gi)].map((m) => (m[2]?.toUpperCase() === "F" ? ((+m[1] - 32) * 5) / 9 : +m[1]));
    if (s.heat === "bake" && !degrees.length) bad.push(`The step "${quote(s.text)}" bakes without an oven temperature in °C.`);
    if (s.heat === "bake" && degrees.some((d) => d < 100 || d > 260)) bad.push(`The step "${quote(s.text)}" has an impossible oven temperature.`);
  }

  for (const n of listed) {
    const least = LEAST.get(n), from = card.steps.findIndex((s) => s.uses.includes(n));
    if (!least || from < 0) continue;
    const own = new Set(stems(n));
    const hot = card.steps.slice(from).filter((s) => s.heat !== "none" && HOT.test(s.text) && (s.uses.includes(n) || stems(s.text).some((w) => own.has(w)) || ALL_OF_IT.test(s.text)));
    const minutes = hot.reduce((a, s) => a + s.minutes, 0);
    if (minutes < least) bad.push(minutes ? `${n} is cooked for only ${minutes} minutes. It needs more.` : `${n} is never cooked after it is added.`);
  }

  const near = closest(card, book);
  if (near?.same && stems(near.title).some((w) => stems(card.title).includes(w) && !words.some((x) => x.has(w)))) bad.push(`This is already a real recipe: ${near.title}. Make a different dish.`);
  return [...new Set(bad)];
}

/** The real recipe that shares most ingredients with the card. */
export function closest(card: Card, book: Book): { id: string; title: string; same: boolean } | undefined {
  const main = (ids: number[]) => new Set(ids.filter((i) => i >= 0 && !book.search.isStaple(i)));
  const mine = main(card.ingredients.map((x) => book.search.idOf(x.name) ?? -1)), title = new Set(stems(card.title));
  let best: { id: string; title: string; same: boolean } | undefined, top = 0;
  for (const e of book.entries) {
    const own = main(e.lines.filter((l) => !l.optional).flatMap((l) => l.any)), both = [...mine].filter((i) => own.has(i)).length;
    if (!both) continue;
    const share = both / (mine.size + own.size - both), score = share + (stems(e.title).some((w) => title.has(w)) ? 0.01 : 0);
    if (score > top) { top = score; best = { id: e.id, title: e.title, same: share === 1 }; }
  }
  return best;
}
