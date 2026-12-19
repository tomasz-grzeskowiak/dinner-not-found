// Cleans both recipe sources and writes the files the website loads.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { Parser, type Ingredient } from "../src/parse.ts";
import { STAPLES } from "../src/search.ts";
import { clean, expand, links, sections } from "./wikitext.ts";

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const items: Ingredient[] = read("data/ingredients.json");
const id = new Map(items.map((x, i) => [x.name, i]));
const parser = new Parser(items);
const byPage = new Map<string, string>();
for (const p of read("data/raw/wikibooks_ingredients.json")) for (const t of [p.title, ...p.redirects]) byPage.set(t.replace("Cookbook:", "").toLowerCase(), p.title.replace("Cookbook:", ""));

export type Line = { text: string; any: number[]; all: boolean; optional: boolean; group?: string };
type Recipe = { id: string; title: string; sub: string; kind: "dinner" | "sweet" | "rest"; intro: string; serves: string; time: string;
  lines: Line[]; steps: { title: string; list: string[] }[]; notes: string[]; url: string; source: "wikibooks" | "public-domain"; by?: string };

const SKIP = /^(cannabutter|magic brownies|space cake|grilled dog|dog biscuits)/i;
const SWEET = /dessert|cake|cookie|confection|pastr|pudding|frosting|icing|muffin|custard|ice cream|candy|sweet recipes|brownie|doughnut|chocolate|tart|waffle|fruit recipes|jam|sweet\b/i;
const REST = /beverage|drink|cocktail|sauce|spice mix|marinade|dressing|condiment|dough|broth|stock recipes|chutney|dip recipes|bread|seasoning|pickle|preserve|syrup|baby food|butter recipes|rub|basic|spread|cheesemaking|fermented/i;
const kindOf = (category: string, all: string[], title: string): Recipe["kind"] => {
  if (/\b(wash|whipped cream|mayonnaise|sauce|dressing|marinade|rub|seasoning|spice( mix)?|syrup|juice|tea|coffee|smoothie|lemonade|dip|relish|chutney|jam|stock|broth|dough|crust|glaze|gravy|vinaigrette|salsa|pesto|powder|butter|ghee|milk|milkshake|chantilly|icing|frosting)( [IVX]+)?$/i.test(title) && !/ with | in /i.test(title)) return "rest";
  if (/\b(cookies?|brownies?|cupcakes?|cheesecake|fudge|ice cream|muffins?)( [IVX]+)?$/i.test(title)) return "sweet";
  if (/pancake|sandwich|salad recipes|pizza/i.test(category)) return "dinner";
  if (SWEET.test(category)) return "sweet";
  if (REST.test(category)) return "rest";
  const s = all.join(" | ");
  if (/recipes for (dessert|cake|cookie|pastr|candy)|dessert recipes|cake recipes|cookie recipes/i.test(s)) return "sweet";
  if (/beverage|cocktail|spice mix|sauce recipes|marinade|condiment/i.test(s) && !/main course|stew|soup/i.test(s)) return "rest";
  return "dinner";
};
const OPTIONAL = /optional|if desired|if you like|for garnish|to garnish|garnish\b|for serving|to serve|for decoration|for dusting|for greasing/i;
// Link texts that mean something more exact than the page they point to.
const EXACT: [RegExp, string, string][] = [[/coconut (milk|cream)/i, "Coconut", "Coconut Milk"], [/(bell|green|red|yellow|sweet) peppers?/i, "Pepper", "Bell Pepper"], [/\bpeppers\b|(hot|chil[ei]|habanero|cayenne) pepper/i, "Pepper", "Chiles"],
  [/(green|spring) onions?|scallions?/i, "Onion", "Green Onion"], [/brown sugar/i, "Sugar", "Brown Sugar"], [/coconut oil/i, "Coconut", "Coconut Oil"], [/coconut oil/i, "Oil and Fat", "Coconut Oil"], [/palm oil/i, "Oil and Fat", "Palm Oil"],
  [/goat('s)? cheese/i, "Cheese", "Goat Cheese"], [/blue cheese/i, "Cheese", "Blue Cheese"], [/tomato sauce/i, "Tomato", "Tomato Sauce"], [/kidney|black|pinto|white bean/i, "Pulses", "Common Bean"]];

// Dropped when the same line also names something exact: "uncooked grains of rice", "juice of 1 lemon".
const VAGUE = new Set(["Grains", "Juice", "Herbs and Spices", "Vegetable", "Fruit", "Nuts and Seeds", "Meat", "Sweeteners", "Flour"]);
const STAPLE = new Set(STAPLES);

function toLine(raw: string, text: string, group: string): Line {
  let names = [...new Set(links(raw).map((l) => {
    const page = byPage.get(l.page.toLowerCase());
    return page && (EXACT.find(([re, from]) => from === page && re.test(l.text))?.[2] ?? page);
  }).filter((x): x is string => !!x))];
  if (!names.length) names = parser.read(text.replace(/\(.*?\)/g, " "), "en", true).found.map((f) => f.name);
  if (!names.length) names = parser.read(text, "en", true).found.map((f) => f.name);
  // "Flour seasoned with salt and pepper": only salt and pepper were links, so the flour was lost.
  const [seasoned, ...salt] = text.split(/,?\s*seasoned with/i);
  if (salt.length && names.every((n) => STAPLE.has(n))) names = [...parser.read(seasoned, "en", true).found.map((f) => f.name), ...names];
  if (/\bcloves?\b/i.test(text) && names.includes("Garlic")) names = names.filter((n) => n !== "Clove");
  const onlySalt = names.includes("Flour") && names.every((n) => n === "Flour" || STAPLE.has(n));
  if (!onlySalt && names.some((n) => !VAGUE.has(n))) names = names.filter((n) => !VAGUE.has(n));
  if (names.length > 1 && names.includes("Bread")) names = names.filter((n) => n !== "Whole Wheat Flour");
  // "Spaetzle, boiled in salted water": the water is not the ingredient.
  if (names.join() === "Water" && !/water/i.test(text.split(",")[0])) names = [];
  const choice = /\bor\b|\/(?!\d)|e\.g\.|such as|your choice/i.test(text.replace(/\bor (more|less|so|to taste|as needed|about)\b/gi, "")) && names.length > 1;
  return { text, any: names.map((n) => id.get(n)!), all: !choice, optional: OPTIONAL.test(text) || /^(for |optional )?(the )?(garnish|garnishes|to serve|serving|optional)\b/i.test(group), ...(group && { group }) };
}

const recipes: Recipe[] = [], dropped: Record<string, string[]> = {};
const drop = (why: string, title: string) => (dropped[why] ??= []).push(title);

for (const r of read("data/raw/wikibooks_recipes.json")) {
  const full = r.title.replace("Cookbook:", ""), text: string = r.text;
  if (SKIP.test(full)) { drop("not for this book", full); continue; }
  if (/\{\{\s*incomplete recipe/i.test(text)) { drop("marked as incomplete", full); continue; }
  const plain = expand(text), s = sections(plain.text), summary = plain.summary;
  const field = (n: string) => clean(summary.match(new RegExp(`\\|\\s*${n}\\s*=([^|\\n]*(?:\\[\\[[^\\]]*\\]\\][^|\\n]*)*)`, "i"))?.[1] ?? "");
  const lines: Line[] = [], steps: Recipe["steps"] = [], notes: string[] = [];
  let area = "", top = "";
  for (const x of s) {
    if (x.level === 2) { top = x.title.toLowerCase(); area = /^ingredient/.test(top) ? "ing" : /^(procedure|preparation|directions|method|instructions|assembly|cooking)/.test(top) ? "step" : /^(warning|notes|tips|variation)/.test(top) ? "note" : ""; }
    const group = x.level > 2 ? x.title : "";
    if (area === "ing") for (const l of x.lines) {
      if (/^[*#]/.test(l)) { const t = clean(l.replace(/^[*#:]+/, "")); if (t) lines.push(toLine(l, t, group)); }
    }
    if (area === "step") {
      const list: string[] = [];
      for (const l of x.lines) {
        const t = clean(l.replace(/^[*#:;]+/, "")); if (!t || /^[{|!]/.test(l)) continue;
        if (/^[#*]+[:*#]/.test(l) && list.length) list[list.length - 1] += " " + t; else list.push(t);
      }
      if (list.length) steps.push({ title: group, list });
    }
    if (area === "note") for (const l of x.lines) { const t = clean(l.replace(/^[*#:]+/, "")); if (t && !/^[{|!]/.test(l)) notes.push((/^warning/.test(top) ? "Warning: " : "") + t); }
  }
  if (!lines.length) { drop("no list of ingredients", full); continue; }
  if (!steps.length) { drop("no steps", full); continue; }
  const m = full.match(/^(.*?)\s*\((.*)\)\s*([IVX]*)$/), intro = s[0].lines.filter((l) => !/^\s*([{|}!*:]|\[\[(File|Image|Category))/i.test(l)).map(clean).filter((t) => t.length > 20 && !t.startsWith("|")).join(" ");
  const cats = [...text.matchAll(/\[\[Category:([^\]|]+)/g)].map((c) => c[1]);
  recipes.push({ id: "", title: m ? (m[1] + " " + m[3]).trim() : full, sub: m?.[2] ?? "", kind: kindOf(field("category"), cats, m ? m[1] : full), intro, serves: field("servings") || field("yield"), time: field("time"),
    lines, steps, notes, url: "https://en.wikibooks.org/wiki/" + encodeURI(r.title.replace(/ /g, "_")).replace(/\?/g, "%3F"), source: "wikibooks" });
}

const md = (t: string) => t.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/[*_`]{1,3}/g, "").replace(/\s+/g, " ").trim();
for (const r of read("data/raw/public_domain_recipes.json")) {
  const [, head = "", body = ""] = r.text.replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const title = head.match(/^title:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? r.path, tags = head.match(/^tags:\s*(.*)$/m)?.[1] ?? "", by = head.match(/^author:\s*["']?(.*?)["']?\s*$/m)?.[1];
  const lines: Line[] = [], steps: Recipe["steps"] = [], notes: string[] = [], intro: string[] = []; let area = "intro", group = "", serves = "", time: string[] = [];
  for (const l of body.split("\n")) {
    const h = l.match(/^(#+)\s*(.*?)\s*#*$/);
    if (h) { const t = md(h[2]); if (/^ingredients/i.test(t)) { area = "ing"; group = ""; } else if (/^(directions|instructions|method|steps|preparation)/i.test(t)) { area = "step"; group = ""; steps.push({ title: "", list: [] }); }
      else if (h[1].length > 2 && (area === "ing" || area === "step")) { group = t; if (area === "step") steps.push({ title: t, list: [] }); } else area = /^(note|tip|warning)/i.test(t) ? "note" : ""; continue; }
    const t = md(l.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "")); if (!t) continue;
    if (/prep time|cook time/i.test(l)) { time.push(t.replace(/^[^\p{L}]*/u, "")); continue; } if (/servings?:/i.test(l)) { serves = t.replace(/^.*?servings?:\s*/i, ""); continue; }
    if (area === "ing") { if (/^\s*[-*+]\s+/.test(l)) lines.push(toLine("", t, group)); else group = t.replace(/:$/, ""); }
    else if (area === "step") { const list = steps.at(-1)!.list; if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(l) || !list.length) list.push(t); else list[list.length - 1] += " " + t; }
    else if (area === "note") notes.push(t); else if (area === "intro") intro.push(t);
  }
  const some = steps.filter((x) => x.list.length);
  if (!lines.length || !some.length) { drop(lines.length ? "no steps" : "no list of ingredients", title); continue; }
  recipes.push({ id: "", title, sub: "", kind: /dessert|sweet|cake|cookie|baking/i.test(tags) ? "sweet" : /drink|sauce|spread|bread|basic|dip|spice|condiment|cheesemaking|seasoning/i.test(tags) ? "rest" : "dinner", intro: intro.join(" "), serves, time: time.join(", "),
    lines, steps: some, notes, url: "https://github.com/ronaldl29/public-domain-recipes/blob/main/" + r.path, source: "public-domain", by });
}

// Some recipes call everything optional. Then the word means nothing, and the dish would look ready with an empty fridge.
for (const r of recipes) {
  const real = r.lines.filter((l) => !l.any.length || l.any.some((i) => !STAPLE.has(items[i].name)));
  if (real.length && real.every((l) => l.optional)) for (const l of r.lines) l.optional = false;
}

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const seen = new Map<string, number>();
recipes.sort((a, b) => a.title.localeCompare(b.title, "en"));
for (const r of recipes) { const s = slug(r.title) || "recipe", n = (seen.get(s) ?? 0) + 1; seen.set(s, n); r.id = n === 1 ? s : `${s}-${n}`; }

const CHUNK = 60;
rmSync("public/data/recipes", { recursive: true, force: true }); mkdirSync("public/data/recipes", { recursive: true });
const index = recipes.map((r) => [r.id, r.title, r.sub, r.kind[0], r.lines.map((l) => l.any.length ? [l.optional ? 1 : 0, l.all ? 1 : 0, ...l.any] : [l.optional ? 1 : 0, 1, -1])]);
writeFileSync("public/data/index.json", JSON.stringify({ chunk: CHUNK, recipes: index }));
for (let i = 0; i < recipes.length; i += CHUNK) writeFileSync(`public/data/recipes/${i / CHUNK}.json`, JSON.stringify(recipes.slice(i, i + CHUNK)));
const table = (file: string) => readFileSync(file, "utf8").split("\n").filter((l) => l.includes(":") && !l.startsWith("#")).map((l) => { const at = l.indexOf(":"); return [l.slice(0, at).trim(), l.slice(at + 1).trim()] as const; });
const polish = new Map(table("data/labels_pl.txt")); // how the Polish page writes an ingredient
const labels = new Map(table("data/labels.txt")), standsIn = Object.fromEntries(table("data/stands_in.txt").map(([k, v]) => [k, v.split("|").map((x) => x.trim())]));
for (const n of [...labels.keys(), ...polish.keys(), ...Object.keys(standsIn), ...Object.values(standsIn).flat()]) if (!id.has(n)) console.warn("no such ingredient:", n);
const ownPolish = new Map(table("data/names_pl.txt").map(([k, v]) => [k, v.split("|")[0].trim()])), taken = new Set(items.flatMap((x) => [...x.en, ...x.pl]));
writeFileSync("public/data/ingredients.json", JSON.stringify({ items: items.map((x) => {
  const pl = polish.get(x.name) ?? ownPolish.get(x.name), label = labels.get(x.name) ?? x.name.toLowerCase();
  // A Polish name that no other ingredient has can also be typed in. "Jam" is a yam in Polish, but people who type it mean jam.
  const known = !pl || pl === "jam" || taken.has(pl) || (!pl.includes(" ") && parser.parse(pl).found.length > 0), typed = known ? x.pl : [...x.pl, pl];
  return [x.name, x.used, x.en, typed, label, ...(pl && pl !== label ? [pl] : [])];
}), standsIn }));

const all = recipes.flatMap((r) => r.lines), kinds: Record<string, number> = {};
for (const r of recipes) kinds[r.kind] = (kinds[r.kind] ?? 0) + 1;
const unknown = all.filter((l) => !l.any.length);
console.log({ recipes: recipes.length, wikibooks: recipes.filter((r) => r.source === "wikibooks").length, kinds, lines: all.length, unknown_lines: unknown.length, recipes_fully_known: recipes.filter((r) => r.lines.every((l) => l.any.length || l.optional)).length });
console.log("dropped:", Object.entries(dropped).map(([k, v]) => `${k}: ${v.length}`).join(", "));
const words = new Map<string, number>();
for (const l of unknown) for (const w of new Set(parser.read(l.text, "en", true).unknown)) words.set(w, (words.get(w) ?? 0) + 1);
if (process.argv.includes("-v")) { console.log([...words].sort((a, b) => b[1] - a[1]).slice(0, 130).map((x) => x.join(" ")).join(", ")); console.log(unknown.filter((_, i) => i % 23 === 0).slice(0, 50).map((l) => l.text.slice(0, 60)).join(" | ")); }
