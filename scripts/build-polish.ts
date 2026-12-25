// Puts the translated texts (scripts/translate.ts) into files for the page: public/data/pl/.
// A text in which a number or a unit changed is tried again sentence by sentence, and if that fails it stays in English.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { easy } from "../src/easy.ts";
import { faithful } from "../src/faithful.ts";
import { sentences, textsOf, type Recipe } from "../src/texts.ts";

const CHUNK = JSON.parse(readFileSync("public/data/index.json", "utf8")).chunk as number, dir = "public/data/recipes/";
const book: Recipe[] = readdirSync(dir).sort((a, b) => parseInt(a) - parseInt(b)).flatMap((f) => JSON.parse(readFileSync(dir + f, "utf8")));
const machine = new Map<string, string>(readFileSync("data/raw/translated-pl.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l)));
/** "a > b" per line, # is a comment. */
const pairs = (file: string) => (existsSync(file) ? readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split(" > ") as [string, string]) : []);
const fixes = pairs("data/fixes_pl.txt").map(([a, b]) => [new RegExp(`(?<!\\p{L})${a}(?!\\p{L})`, "giu"), b] as const), titles = new Map(pairs("data/titles_pl.txt"));
const bare = pairs("data/titles_pl.txt").find((p) => p.length !== 2 || !p[1]);
if (bare) throw new Error("no translation in titles_pl.txt: " + bare);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tidy = (en: string, pl: string) => {
  let s = pl.trim().replace(/(\d) ?° ?([FC])\b/g, "$1 °$2").replace(/(\d) ?[-–] ?(?=\d)/g, "$1–");
  if (/\b(beat|whisk)\b[^.]{0,20}\begg(s?)\b(?! white)/i.test(en)) s = s.replace(/\bubij(aj)?(?= jaj)/gi, (m) => (m[0] === "U" ? "R" : "r") + (m.length > 4 ? "oztrzepuj" : "oztrzep")).replace(/(jajk\p{L}) ubić/giu, "$1 roztrzepać");
  if (/\bsticks?\b/i.test(en) && /butter|margarine/i.test(en)) s = s.replace(/(?<!\p{L})(patycz\p{L}+|sztyft\p{L}*)/giu, (m) => (/ków$/.test(m) ? "kostek" : /ki$/.test(m) ? "kostki" : /ka$/.test(m) ? "kostki" : "kostka"));
  for (const [a, b] of fixes) s = s.replace(a, (m) => (/^\p{Lu}/u.test(m) ? cap(b) : b));
  return /^\p{Lu}/u.test(en) ? cap(s) : s;
};
let whole = 0, inParts = 0, english = 0, missing = 0;
// Now and then the translator gives a sentence back in English. Then the same sentence with or without its full stop is tried.
const other = (s: string) => (s.endsWith(".") ? s.slice(0, -1) : s + ".");
const unchanged = (s: string, m: string) => m === s && /\p{L}+\s+\p{L}+\s+\p{L}+/u.test(s);
/** True when a whole sentence of the English text is still there in the Polish one. */
const leftover = (en: string, pl: string) => { const parts = sentences(en).flatMap((x) => x.split(/(?<=;) /)); return parts.length > 1 && parts.some((x) => /\p{L}+\s+\p{L}+/u.test(x) && pl.includes(x.replace(/[.;]$/, ""))); };
function asked(s: string): string | undefined {
  const m = machine.get(s);
  if (m === undefined || !unchanged(s, m)) return m;
  const v = machine.get(other(s));
  if (v === undefined) return void again.add(other(s));
  return unchanged(other(s), v) ? "" : s.endsWith(".") ? v.replace(/[.!]?$/, ".") : v.replace(/\.$/, "");
}
const again = new Set<string>(), kept = new Set<string>(), done = new Map<string, string | 0>();
function polish(text: string): string | 0 {
  if (!/\p{L}{2}/u.test(text)) return 0;
  if (done.has(text)) return done.get(text)!;
  const full = easy(text), one = (s: string) => { const m = asked(s); if (m === undefined) return undefined; if (!m) return ""; const p = tidy(s, m); return faithful(s, p) && !leftover(s, p) ? p : ""; };
  let p = one(full);
  if (p === undefined) missing++;
  if (p) whole++;
  else if (p === "") {
    const parts = sentences(full).map(one);
    if (parts.length > 1 && parts.every(Boolean)) { p = parts.join(" "); inParts++; } else { if (parts.some((x) => x === undefined)) again.add(full); kept.add(full); english++; }
  }
  done.set(text, p || 0);
  return p || 0;
}

const names = book.map((r) => [titles.get(r.title) ?? (polish(r.title) || r.title), r.sub && (titles.get(r.sub) ?? (polish(r.sub) || r.sub))]);
const known = new Set(book.flatMap((r) => [r.title, r.sub])), strange = [...titles.keys()].filter((t) => !known.has(t));
if (strange.length) throw new Error("not a title in the book: " + strange.slice(0, 5).join("; "));
mkdirSync("public/data/pl", { recursive: true });
writeFileSync("public/data/pl/titles.json", JSON.stringify(names));
for (let i = 0; i < book.length; i += CHUNK) writeFileSync(`public/data/pl/${i / CHUNK}.json`, JSON.stringify(book.slice(i, i + CHUNK).map((r) => textsOf(r).slice(2).map(polish))));
writeFileSync("data/raw/again.json", JSON.stringify([...again]));
writeFileSync("data/raw/kept.json", JSON.stringify([...kept].map((s) => [s, machine.get(s)]), null, 1));
console.log(`different texts: ${whole} translated, ${inParts} sentence by sentence, ${english} stay in English (${again.size} can be tried again), ${missing} not translated yet`);
console.log(`titles: ${titles.size} rewritten after review`);
