// Lists wiki markup that survived the cleaning.
import { readdirSync, readFileSync } from "node:fs";
const all = readdirSync("public/data/recipes").flatMap((f) => JSON.parse(readFileSync("public/data/recipes/" + f, "utf8")));
const bad = /\[\[|\]\]|\{\{|\}\}|<\/?\w+>|'{3}|Category:/; let n = 0;
for (const r of all) for (const [k, t] of [["title", r.title], ["sub", r.sub], ["intro", r.intro], ["time", r.time], ["serves", r.serves], ...r.lines.map((l: any) => ["line", l.text]), ...r.steps.flatMap((s: any) => [["head", s.title], ...s.list.map((x: string) => ["step", x])]), ...r.notes.map((x: string) => ["note", x])]) if (bad.test(t)) { n++; if (n < 25) { const i = t.search(bad); console.log(r.title, "|", k, "|", t.slice(Math.max(0, i - 50), i + 60)); } }
console.log("leftovers:", n);
