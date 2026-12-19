// How many ingredient lines of the 448 Public Domain Recipes (not used to build the dictionary) contain a known ingredient?
import { readFileSync } from "node:fs";
import { Parser } from "../src/parse.ts";
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const parser = new Parser(read("data/ingredients.json"));
let lines = 0, known = 0, recipes = 0, full = 0; const miss = new Map<string, number>();
for (const r of read("data/raw/public_domain_recipes.json")) {
  const part = r.text.match(/^#+\s*Ingredients[^\n]*\n([\s\S]*?)(?=^#+\s|(?![\s\S]))/im)?.[1]; if (!part) continue;
  let all = true, any = false;
  for (const l of part.split("\n").filter((x: string) => /^\s*[-*]\s+/.test(x))) {
    any = true; lines++; const p = parser["read"](l.replace(/\(.*?\)|\[|\]/g, " "), "en");
    if (p.found.length) known++; else { all = false; for (const u of p.unknown) miss.set(u, (miss.get(u) ?? 0) + 1); }
  }
  if (any) { recipes++; if (all) full++; }
}
console.log({ recipes, lines, known, share: +(known / lines).toFixed(3), recipes_fully_known: full });
console.log([...miss].sort((a, b) => b[1] - a[1]).slice(0, 45).map((x) => x.join(" ")).join(", "));
