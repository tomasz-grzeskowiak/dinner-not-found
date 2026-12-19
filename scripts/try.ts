import { readFileSync } from "node:fs";
import { Parser } from "../src/parse.ts"; import { readIndex, Search } from "../src/search.ts";
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const items = read("data/ingredients.json"), entries = readIndex(read("public/data/index.json").recipes), names = new Set(items.map((x: any) => x.name));
const stands = Object.fromEntries(readFileSync("data/stands_in.txt", "utf8").split("\n").filter((l) => l.includes(":") && !l.startsWith("#")).map((l) => { const [a, b] = l.split(":"); return [a.trim(), b.split("|").map((x) => x.trim())]; }));
console.log("stands_in names without an ingredient:", [...new Set(Object.entries(stands).flat(2))].filter((n: any) => !names.has(n)));
const s = new Search(entries, items, stands), p = new Parser(items);
for (const q of process.argv.slice(2)) {
  const have = p.parse(q).found.map((f) => s.idOf(f.name)!); const t = performance.now(), r = s.find(have, "dinner"), ms = performance.now() - t;
  console.log(`\n== ${q} -> ${have.map((i) => items[i].name)} | ${r.length} dinners, ${r.filter((m) => !m.missing.length).length} with nothing missing, ${ms.toFixed(0)} ms`);
  for (const m of r.slice(0, 9)) console.log(`  [${items[m.under].name}] ${m.entry.title} (uses ${m.used.map((i) => items[i].name)}) missing: ${m.missing.map((x) => x.map((i) => items[i].name).join("/") || "?").join(", ") || "-"}`);
  if (!r.length) console.log("  unlock:", s.unlock(have, "dinner").map((u) => `${u.ids.map((i) => items[i].name)} +${u.recipes}`));
}
const top = items.slice(0, 300), none = top.filter((x: any) => !s.isStaple(s.idOf(x.name)!) && !s.find([s.idOf(x.name)!], "dinner").length);
console.log("\nof the 300 most used ingredients, alone they find no dinner:", none.length, none.slice(0, 40).map((x: any) => x.name).join(", "));
const dead = none.filter((x: any) => !s.unlock([s.idOf(x.name)!], "dinner").length);
console.log("and nothing to suggest for:", dead.length, dead.map((x: any) => x.name).join(", "));
