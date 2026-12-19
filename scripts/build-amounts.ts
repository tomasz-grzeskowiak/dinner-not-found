// How much of each ingredient real recipes use per person. Writes public/data/amounts.json: name -> [low, high] in grams or ml, and [low, high] in pieces.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const items: [string][] = read("public/data/ingredients.json").items;
const SIZE: Record<string, number> = { g: 1, gram: 1, grams: 1, kg: 1000, oz: 28, ounce: 28, ounces: 28, lb: 454, lbs: 454, pound: 454, pounds: 454, ml: 1, l: 1000, cup: 240, cups: 240, tbsp: 15, tablespoon: 15, tablespoons: 15, tsp: 5, teaspoon: 5, teaspoons: 5, pinch: 0.5, pinches: 0.5, pint: 480, quart: 950, quarts: 950 };
const PIECE = /^(large|medium|small|whole|ea|ripe|cloves?|slices?|heads?|sprigs?|sticks?|pieces?|fresh|red|green)$/;
const FRACTION: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 0.33, "⅔": 0.67, "⅛": 0.125 };
const number = (s: string) => s.trim().split(/\s+/).reduce((sum, t) => {
  const m = t.match(/^(\d*\.?\d*)([½¼¾⅓⅔⅛]?)$/), f = t.match(/^(\d+)\/(\d+)$/);
  return sum + (f ? +f[1] / +f[2] : m ? (+m[1] || 0) + (FRACTION[m[2]] ?? 0) : NaN);
}, 0);

const size = new Map<string, number[]>(), pieces = new Map<string, number[]>();
for (const f of readdirSync("public/data/recipes")) for (const r of read("public/data/recipes/" + f)) {
  const people = +(r.serves.match(/^\s*(\d+)(?!\d| ?(cookies|pieces|loaves|cakes?))/)?.[1] ?? 4);
  if (people < 1 || people > 12) continue;
  for (const l of r.lines) {
    if (l.any.length !== 1) continue;
    const m = l.text.replace(/\([^)]*\)/g, " ").match(/^\s*([\d½¼¾⅓⅔⅛.\/ ]+)(?:\s*[–-]\s*[\d½¼¾⅓⅔⅛.\/ ]+)?\s*([a-zA-Z]+)/);
    const n = m ? number(m[1]) : NaN, unit = m?.[2].toLowerCase() ?? "", name = items[l.any[0]][0];
    if (!(n > 0)) continue;
    const [to, value] = SIZE[unit] ? [size, (n * SIZE[unit]) / people] : PIECE.test(unit) || name.toLowerCase().includes(unit.replace(/(e?s)$/, "")) ? [pieces, n / people] : [null, 0];
    to?.set(name, [...(to.get(name) ?? []), value]);
  }
}
// The middle 90% of real amounts, with room for half as little and half as much again.
const range = (v?: number[]) => { if (!v || v.length < 8) return null; v.sort((a, b) => a - b); const at = (q: number) => v[Math.round(q * (v.length - 1))]; return [at(0.05) / 2, at(0.95) * 1.5].map((x) => +x.toPrecision(2)); };
const out: Record<string, (number[] | null)[]> = {};
for (const [name] of items) { const a = range(size.get(name)), b = range(pieces.get(name)); if (a || b) out[name] = [a, b]; }
writeFileSync("public/data/amounts.json", JSON.stringify(out));
console.log(Object.keys(out).length, "ingredients");
for (const n of ["Egg", "Chicken", "Flour", "Salt", "Rice", "Garlic", "Onion", "Potato", "Butter", "Salmon", "Cabbage", "Pepper", "Soy Sauce"]) console.log(n, JSON.stringify(out[n]));
