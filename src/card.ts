// The wild card: the text the model writes, and the check it has to pass. The check uses no model.
import type { Book } from "./data.ts";
import { STAPLES } from "./search.ts";
import { plain } from "./words.ts";

export const UNITS = ["g", "ml", "tbsp", "tsp", "pinch", "piece", "clove", "slice"] as const;
export const HEATS = ["none", "fry", "boil", "bake", "grill"] as const;
export type Card = {
  title: string;
  ingredients: { name: string; amount: number; unit: (typeof UNITS)[number]; ready?: boolean; said?: string }[]; // ready: "canned", "smoked" or "cooked", so it needs no heat. said: the line as the model wrote it
  steps: { text: string; uses: string[]; heat: (typeof HEATS)[number]; minutes: number }[];
};
export type Amounts = Record<string, ([number, number] | null)[]>;
export const PEOPLE = 2;

/** What the model may use: the fridge, and the things every kitchen has. */
export const allowed = (fridge: string[]) => [...new Set([...fridge, "Salt", "Pepper", "Vegetable Oil", "Olive Oil", "Water"])];

const UNIT: Record<string, (typeof UNITS)[number]> = { gram: "g", grams: "g", milliliters: "ml", millilitres: "ml", tablespoon: "tbsp", tablespoons: "tbsp", teaspoon: "tsp", teaspoons: "tsp" };
const unit = (s: string) => { const w = s.toLowerCase(), one = w.replace(/s$/, ""); return UNIT[w] ?? UNITS.find((u) => u === w || u === one) ?? (one === "pinche" ? "pinch" : "piece"); };

/** The least and the most minutes a text names. "4 minutes on each side" may be counted as 4 or 8. */
function times(text: string): [number, number] | undefined {
  const said = [...text.replace(/\b(after|for the (first|last)) \d+ min\w*/gi, "").matchAll(/(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(?:more |further )?min/gi)].map((m) => [+m[1], +(m[2] ?? m[1])]);
  const sides = /each side|per side|both sides|each way/i.test(text) ? 2 : 1;
  return said.length ? [Math.min(...said.map((x) => x[0])), said.reduce((a, x) => a + x[1], 0) * sides] : undefined;
}

const PARTS: Record<string, number> = { "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 1 / 8 };
/** "200 g", "1/2 tsp", "1 ½ tbsp", "2 x 150g fillets", "pinch", "juice of 1 lemon". Undefined if it names no amount. */
function measure(text: string) {
  const t = text.replace(/(\d+)?\s*([½¼¾⅓⅔⅛])/g, (_, n, f) => String(+(n ?? 0) + PARTS[f])).replace(/(\d+)\s+(\d+)\/(\d+)/, (_, n, a, b) => String(+n + a / b));
  const n = t.match(/(\d+(?:\.\d+)?)(?:\/(\d+))?(?:\s*[-–]\s*\d+)?\s*([a-z]*)/i), bare = t.match(/\b(pinch|tbsp|tsp|tablespoon|teaspoon|clove|slice|piece|handful)\b/i);
  return n ? { amount: +n[1] / +(n[2] ?? 1), unit: unit(n[3]) } : bare ? { amount: 1, unit: unit(bare[1]) } : undefined;
}

/** Reads the model's plain text: a title, "- Salmon: 200 g" lines and "1. (8 min) Fry the salmon." lines. What a step uses and whether it is hot come from its words. */
export function readCard(text: string, fridge: string[], book: Book): Card {
  const card: Card = { title: "", ingredients: [], steps: [] }, names = allowed(fridge);
  for (const raw of text.split("\n")) {
    const l = raw.replace(/[*#`]/g, "").trim(); let m: RegExpMatchArray | null;
    if ((m = l.match(/^\d+[.)]\s*(?:\((\d+)(?:\s*[-–]\s*\d+)?\s*min[a-z]*\.?\)\s*)?(.+)/i))) card.steps.push({ text: m[2], uses: [], heat: isHot(m[2]) ? "fry" : "none", minutes: +(m[1] ?? 0) });
    else if ((m = l.match(/^[-•]\s*([^:]+):\s*(.+)/))) {
      const said = m[1].trim(), name = names.find((n) => plain(n) === plain(said)) ?? book.parser.read(said, "en", true).found[0]?.name ?? said;
      const ready = /\b(canned|tinned|jarred|smoked|pickled|cured|(pre-?)?cooked)\b/i.test(l) && !/\buncooked\b/i.test(l);
      card.ingredients.push({ name, ...(measure(m[2]) ?? { amount: STAPLES.includes(name) ? 1 : 0, unit: "pinch" }), ...(ready && { ready }), said: `${said}: ${m[2].trim()}` });
    } else if (!card.title) card.title = l.replace(/^title:\s*/i, "");
  }
  for (const s of card.steps) {
    const said = times(s.text); // the words are what people read, so they win over the time in brackets
    if (said) s.minutes = said[1];
    const told = new Set(stems(s.text));
    s.uses = card.ingredients.map((x) => x.name).filter((n) => aliases(n, book).some((a) => a.length && a.every((w) => told.has(w))));
    // "Remove the sardine from its tin." Only for food sold that way, because a roast also comes out of a tin.
    if (FROM_TIN.test(s.text)) for (const x of card.ingredients) if (TINNED.has(x.name) && s.uses.includes(x.name)) x.ready = true;
  }
  return card;
}

const SIZE: Partial<Record<Card["ingredients"][0]["unit"], number>> = { g: 1, ml: 1, tbsp: 15, tsp: 5, pinch: 0.5 };
// Words that name food in general, or that the ingredient reader mistakes for food: "fry" looks like French fries, "crisp" like potato crisps.
const GENERAL = new Set(["French Fries", "Potato Chips", "Meat", "Vegetable", "Fish", "Seafood", "Herbs and Spices", "Pulses", "Grains", "Juice", "Fruit", "Dough", "Citrus", "Sweeteners", "Oil and Fat", "Nuts and Seeds", "Cooking Spray"]);
const HOT = /\b(fr(y|ies|ied|ying)|saut|boil|simmer|bak(e|es|ed|ing)|roast|grill|toast|cook|heat|warm|melt|brown|steam|poach|stew|sear|char|broil|reduce|wilt|caramelis|carameliz)/i;
const COOKS = /\b(fry|saut[eé]|boil|simmer|bake|roast|grill|toast|cook|steam|poach|stew|sear|broil)(?![a-zé])/i; // "cook", not "the cooked rice"
const ON_STOVE = /\b(pan|skillet|wok|pot|oven)\b/i;
const isHot = (text: string) => COOKS.test(text) || (HOT.test(text) && ON_STOVE.test(text));
const APART = /\b(separate|another|meanwhile|set aside|remove|take out|transfer|in an? )/i;
const ALL_OF_IT = /\b(mixture|everything|batter|patt(y|ies)|dough|soup|stew|casserole|omelette|frittata|pancakes?|fritters?)\b/i;
// The least time on the heat, in minutes. Lower than any recipe would say: it catches raw food, it does not replace a thermometer.
const RAW: [number, string[]][] = [
  [8, ["Chicken", "Turkey", "Duck", "Goose", "Quail", "Pork", "Sausage", "Kielbasa", "Giblets", "Game"]],
  [4, ["Beef", "Bison", "Lamb and Mutton", "Veal", "Goat", "Venison", "Rabbit", "Meat", "Liver", "Kidney", "Bacon", "Pancetta"]],
  [4, ["Fish", "Salmon", "Cod", "Haddock", "Tilapia", "Catfish", "Trout", "Mackerel", "Herring", "Sardine", "Hake", "Halibut", "Carp", "Pike", "Eel", "Mahi-mahi", "Pompano", "Snoek", "Skate", "Yellowtail"]],
  [2, ["Shrimp", "Scallop", "Squid", "Crab", "Crawfish", "Lobster", "Mussel", "Clam", "Seafood", "Shellfish", "Egg", "Flour", "Wheat Flour", "Whole Wheat Flour", "Cornmeal"]],
  [8, ["Rice", "Potato", "Sweet Potato", "Buckwheat", "Quinoa", "Millet"]], [25, ["Barley", "Wild Rice"]], [15, ["Cassava"]], [12, ["Lentil", "Dal"]],
  [6, ["Pasta", "Spaghetti", "Macaroni", "Linguine", "Orzo"]], [2, ["Noodle", "Ramen Noodle", "Udon", "Soba", "Gnocchi"]], [5, ["Eggplant"]], [3, ["Green Bean"]],
];
const LEAST = new Map(RAW.flatMap(([m, names]) => names.map((n) => [n, m] as const)));

const TINNED = new Set(["Fish", "Salmon", "Mackerel", "Herring", "Sardine", "Trout", "Crab", "Mussel", "Clam", "Lentil"]);
const IT = /\b(it|them)\b/i; // means the food named in the same step, if there is one
const FROM_TIN = /\b(tinned|canned|(from|in) (its|the|a) (tin|can|jar))\b/i;
const OVEN = /\b(oven|roast|bake)\b/i, DISH = /\b(dish|tray|sheet|tin|oven)\b/i;
const DONE = /cooked through|no longer pink|fully cooked/i; // a cut small piece may be done sooner, if the text says what to look for
const PACKAGE = /\b(packag(e|ing)|packet) (direction|instruction)s?\b/i; // for rice, pasta and the like: the packet knows the time
const DRY = ["Rice", "Lentil", "Quinoa", "Barley", "Buckwheat", "Millet"], WET = ["Broth and Stock", "Milk", "Cream", "Tomato", "Coconut Milk", "Wine", "Yogurt"];
// Names for a whole kind of food, if one of the kind is on the list.
const KINDS: Record<string, string[]> = { Pasta: ["Spaghetti", "Macaroni", "Linguine", "Orzo", "Noodle"], Noodle: ["Pasta", "Spaghetti", "Linguine", "Vermicelli", "Ramen Noodle", "Udon", "Soba"], "Béchamel Sauce": ["Milk"], "Whipped Cream": ["Cream"] };
const PART = new Set(["sauce", "juice", "zest", "fat", "yolk", "white", "leaf", "leave"]); // "tomato sauce" is made of tomato
/** Kitchen words that sound like food: "mince the garlic", "until a smooth cream forms". "Beef mince" and "the cream" stay. */
const noFalseFood = (text: string) => text
  .replace(/(?<!\b(?:the|beef|pork|lamb|turkey|chicken|meat|of|with|add|raw)\s)\bmince\b/gi, "chop")
  .replace(/\b(smooth|thick|light|pale|fluffy)( and \w+)? cream\b(?=\s*(forms?\b|[.,;]|$))/gi, "$1 mix").replace(/\bcream sauce\b/gi, "sauce");
const PREP = /^\W*(peel|rinse|drain|wash|slice|chop|dice|cut|grate|mince|crush|halve|quarter|trim|shred|core|pit|tear|crumble|soak|roughly|finely|thinly)\b/i;
const JOINS = /\b(add|mix|combine|toss|stir|pour|fold|whisk|season|into (the|a) (bowl|pan|pot|dish)|serve|top|spread|sprinkle|arrange|place|put|(over|with) the)\b/i;
const TOGETHER = /\bthe (\w+ )?(vegetables|fillets?|meat|fish|slices|cubes|wedges|pieces|strips|florets|leaves|greens|nuts|fruit|herbs|ingredients)\b|\b(all (the )?ingredients|(combine|toss|put|place) everything)\b/i;

/** Every name of an ingredient, as word stems. "Cheddar Cheese" is also just "cheddar" or "cheese", "Vegetable Oil" also "oil". */
const aliases = (name: string, book: Book) => {
  const own = stems(name), all = (book.items[book.search.idOf(name) ?? -1]?.en ?? []).map(stems);
  return [own, ...all, ...(own.length > 1 ? own.map((w) => [w]) : []), ...Object.keys(KINDS).filter((k) => KINDS[k].includes(name) && /^(Pasta|Noodle)$/.test(k)).map(stems)];
};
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
  const isListed = (text: string) => { const all = stems(text), own = all.filter((x) => !PART.has(x)); return words.some((w) => (own.length ? own : all).every((x) => w.has(x))); };
  const stranger = (text: string) => book.parser.read(noFalseFood(text), "en", true).found.filter((f) => !GENERAL.has(f.name) && !listed.has(f.name) && !free.has(f.name) && !KINDS[f.name]?.some((k) => listed.has(k)) && !isListed(f.text));
  for (const f of stranger(card.title)) bad.push(`The title names ${f.text}, which is not in the ingredients.`);
  for (const s of card.steps) for (const f of stranger(s.text)) bad.push(`The step "${quote(s.text)}" names ${f.text}, which is not in the ingredients.`);

  // "Drain the beans", and then they are never heard of again.
  for (const n of listed) {
    const last = card.steps.findLastIndex((s) => s.uses.includes(n)), s = card.steps[last];
    if (s && last < card.steps.length - 1 && PREP.test(s.text) && !JOINS.test(s.text) && !isHot(s.text) && !card.steps.slice(last + 1).some((x) => TOGETHER.test(x.text))) bad.push(`${n} is prepared, but no later step adds it to the dish.`);
  }
  const water = card.ingredients.find((x) => x.name === "Water" && x.unit === "ml"), dry = card.ingredients.find((x) => DRY.includes(x.name) && x.unit === "g" && !x.ready);
  if (water && dry && water.amount < dry.amount * 1.2 && !names.some((n) => WET.includes(n))) bad.push(`${water.amount} ml of Water is too little for ${dry.amount} g of ${dry.name}.`);

  for (const { name, amount, unit } of card.ingredients) {
    const known = amounts[name] ?? [null, null], size = SIZE[unit];
    const range = size ? known[0] ?? [0.05, 500] : known[1] ?? [0.05, 4], each = (amount * (size ?? 1)) / PEOPLE;
    if (!(amount > 0)) bad.push(`The amount of ${name} is missing.`);
    else if (name !== "Water" && each > range[1]) bad.push(`${amount} ${unit} of ${name} is too much for ${PEOPLE} people.`);
    else if (name !== "Water" && each < range[0] && !STAPLES.includes(name)) bad.push(`${amount} ${unit} of ${name} is too little for ${PEOPLE} people.`);
  }

  let set = false; // the oven temperature was given in this step or before
  for (const s of card.steps) {
    const said = times(s.text);
    if (s.text.trim().length < 8) bad.push("A step is empty.");
    if (s.minutes < 0 || s.minutes > 300) bad.push(`The step "${quote(s.text)}" takes ${s.minutes} minutes.`);
    if (said && (s.minutes < said[0] || s.minutes > said[1])) bad.push(`The step "${quote(s.text)}" names a different time than its ${s.minutes} minutes.`);
    // "until the chicken reaches 74°C inside" is not about the oven.
    const ofOven = s.text.split(/(?<=[.;])\s|\s[–—-]\s/).filter((x) => !/\b(internal|inside|core|cent(er|re)|thermometer)\b/i.test(x) && !(/\breach/i.test(x) && !/oven/i.test(x))).join(" ");
    const degrees = [...ofOven.matchAll(/(\d{2,3})\s*(?:°|º|degrees)\s*(C|F)?/gi)].map((m) => (m[2]?.toUpperCase() === "F" ? ((+m[1] - 32) * 5) / 9 : +m[1]));
    const oven = /\b(bake|roast)(?![a-z])/i.test(s.text);
    set ||= degrees.length > 0;
    if (oven && !set) bad.push(`The step "${quote(s.text)}" bakes without an oven temperature in °C.`);
    if (/oven|bake|roast/i.test(s.text) && degrees.some((d) => d < 100 || d > 260)) bad.push(`The step "${quote(s.text)}" has an impossible oven temperature.`);
  }

  for (const n of listed) {
    const least = LEAST.get(n), from = card.steps.findIndex((s) => s.uses.includes(n));
    if (!least || from < 0 || card.ingredients.some((x) => x.name === n && x.ready)) continue;
    const own = new Set(stems(n));
    // Once it is in the hot pan it keeps cooking, until something is taken out or a second pan appears.
    let minutes = 0, inPan = false, inDish = false, done = false;
    for (const s of card.steps.slice(from)) {
      if (APART.test(s.text)) inPan = false;
      if (s.uses.includes(n) && DISH.test(s.text)) inDish = true; // "put the potatoes in the dish", and later "roast for 30 minutes"
      if (!isHot(s.text) && (s.heat === "none" || !HOT.test(s.text))) continue;
      const before = s.text.split(/\b(?:and )?serve\b/i)[0], served = before !== s.text && isHot(before) && !stems(before).some((w) => own.has(w)); // "roast the duck and serve it on the barley"
      const named = !served && (s.uses.includes(n) || stems(s.text).some((w) => own.has(w)));
      const joins = /\b(add|pour|stir|return|mix|combine|toss|the same (pan|pot))\b/i.test(s.text); // "fry the egg" in between is another pan
      if (named || (inPan && joins) || (inDish && OVEN.test(s.text)) || s.uses.every((u) => STAPLES.includes(u)) || ALL_OF_IT.test(s.text) || (IT.test(s.text) && !s.uses.some((u) => !STAPLES.includes(u)))) minutes += s.minutes;
      if (named && PACKAGE.test(s.text)) minutes = Math.max(minutes, least);
      if (named) { inPan = true; done ||= DONE.test(s.text); } else if (!joins && s.uses.some((u) => !STAPLES.includes(u))) inPan = false;
    }
    if (minutes < (done ? least / 2 : least)) bad.push(minutes ? `${n} is cooked for only ${minutes} minutes. It needs more.` : `${n} is never cooked after it is added.`);
  }

  const near = closest(card, book);
  if (near?.same && stems(near.title).some((w) => stems(card.title).includes(w) && !words.some((x) => x.has(w)))) bad.push(`This is already a real recipe: ${near.title}. Make a different dish.`);
  return [...new Set(bad)];
}

/** The real recipe that shares most ingredients with the card. */
export function closest(card: Card, book: Book): { id: string; title: string; same: boolean; share: number } | undefined {
  const main = (ids: number[]) => new Set(ids.filter((i) => i >= 0 && !book.search.isStaple(i)));
  const mine = main(card.ingredients.map((x) => book.search.idOf(x.name) ?? -1)), title = new Set(stems(card.title));
  let best: { id: string; title: string; same: boolean; share: number } | undefined, top = 0;
  for (const e of book.entries) {
    const own = main(e.lines.filter((l) => !l.optional).flatMap((l) => l.any)), both = [...mine].filter((i) => own.has(i)).length;
    if (!both) continue;
    const share = both / (mine.size + own.size - both), score = share + (stems(e.title).some((w) => title.has(w)) ? 0.01 : 0);
    if (score > top) { top = score; best = { id: e.id, title: e.title, same: share === 1, share }; }
  }
  return best;
}
