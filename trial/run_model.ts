// Variant B: the dictionary first, then the small model for every word the dictionary does not know.
// Usage: node trial/run_model.ts 0.93 file...
import { readFileSync, writeFileSync } from "node:fs";
import { Parser } from "../src/parse.ts";
import { loadModel } from "./embed.ts";
const [limit, ...files] = process.argv.slice(2);
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const items = read("data/ingredients.json"), parser = new Parser(items), embed = await loadModel();
const names = items.flatMap((x: any) => [...x.en, ...x.pl].map((a: string) => [a, x.name]));
const vec = await embed(names.map((n: any) => n[0]));
for (const file of files) {
  const changes: string[] = [], rows = [];
  for (const s of read(file)) {
    const r = parser.parse(s.text), got = r.found.map((f) => f.name);
    const uv = r.unknown.length ? await embed(r.unknown) : [];
    uv.forEach((v, u) => {
      let b = -1, k = 0;
      vec.forEach((w, i) => { let d = 0; for (let j = 0; j < v.length; j++) d += v[j] * w[j]; if (d > b) { b = d; k = i; } });
      if (b >= Number(limit) && !got.includes(names[k][1])) { got.push(names[k][1]); changes.push(`${s.id}: ${r.unknown[u]} -> ${names[k][1]} (${b.toFixed(3)})`); }
    });
    const ok = s.expected.every((e: string[]) => e.some((n) => got.includes(n))) && got.every((n) => s.expected.some((e: string[]) => e.includes(n))) && r.lang === s.lang;
    rows.push({ id: s.id, text: s.text, ok, got });
  }
  console.log(file, `dictionary + model at ${limit}: ${rows.filter((r) => r.ok).length}/${rows.length}`, "| added by the model:", changes.join("; ") || "nothing");
  writeFileSync(file.replace(".json", ".model.json"), JSON.stringify(rows, null, 1));
}
