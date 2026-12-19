import { readFileSync, readdirSync } from "node:fs";
const items = JSON.parse(readFileSync("data/ingredients.json", "utf8"));
const all = readdirSync("public/data/recipes").flatMap((f) => JSON.parse(readFileSync("public/data/recipes/" + f, "utf8")));
const show = (r: any) => { console.log(`\n# ${r.title} [${r.kind}] ${r.time} | ${r.serves}`); for (const l of r.lines) console.log(`  ${l.text.slice(0, 95)}  => ${l.any.map((i: number) => items[i].name).join(l.all ? " + " : " / ") || "???"}${l.optional ? " (optional)" : ""}`); };
if (process.argv[2] === "sample") { let seed = Number(process.argv[3]); const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { const r = all[Math.floor(rnd() * all.length)], l = r.lines[Math.floor(rnd() * r.lines.length)]; console.log(`${l.text.slice(0, 100)} => ${l.any.map((i: number) => items[i].name).join(l.all ? " + " : " / ") || "???"}${l.optional ? " (opt)" : ""}`); } }
else for (const q of process.argv.slice(2)) all.filter((r: any) => r.title === q).slice(0, 2).forEach(show);
