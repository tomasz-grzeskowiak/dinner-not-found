// Usage: node trial/run.ts [sentences file]
import { readFileSync, writeFileSync } from "node:fs";
import { Parser } from "../src/parse.ts";

const file = process.argv[2] ?? "trial/sentences.json";
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const parser = new Parser(read("data/ingredients.json"));
const rows = read(file).map((s: any) => {
  const r = parser.parse(s.text), names = r.found.map((f) => f.name);
  const missed = s.expected.filter((e: string[]) => !e.some((n) => names.includes(n))).map((e: string[]) => e[0]);
  const added = names.filter((n) => !s.expected.some((e: string[]) => e.includes(n)));
  return { id: s.id, lang: s.lang, text: s.text, ok: !missed.length && !added.length && r.lang === s.lang, read_as: r.lang, missed, added, unknown: r.unknown };
});
const pass = (l?: string) => { const x = rows.filter((r: any) => !l || r.lang === l); return `${x.filter((r: any) => r.ok).length}/${x.length}`; };
console.log(`dictionary only: ${pass()} (en ${pass("en")}, pl ${pass("pl")})`);
for (const r of rows) if (!r.ok || process.argv.includes("-v")) console.log(r.id, r.ok ? "ok" : "FAIL", JSON.stringify(r.text), "missed", r.missed, "added", r.added, "unknown", r.unknown, r.read_as);
writeFileSync(file.replace(".json", ".dictionary.json"), JSON.stringify(rows, null, 1));
