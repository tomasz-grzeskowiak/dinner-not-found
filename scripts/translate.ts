// Translates the whole book with the translator built into desktop Chrome. No server of anybody else is involved.
// Usage: node scripts/translate.ts pl, then open http://localhost:5195 in Chrome. It can be stopped and started again.
// The answers go to data/raw/translated-pl.jsonl, one [text, translation] per line. build-polish.ts makes the files for the page.
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { easy } from "../src/easy.ts";
import { sentences, textsOf, type Recipe } from "../src/texts.ts";

const to = process.argv[2] ?? "pl", out = `data/raw/translated-${to}.jsonl`, dir = "public/data/recipes/";
const book: Recipe[] = readdirSync(dir).sort((a, b) => parseInt(a) - parseInt(b)).flatMap((f) => JSON.parse(readFileSync(dir + f, "utf8")));
const done = new Set(existsSync(out) ? readFileSync(out, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)[0]) : []);
const whole = new Set(book.flatMap(textsOf).map(easy).filter((s) => /\p{L}{2}/u.test(s)));
// Second round, with "again": long texts in which an amount got lost, sentence by sentence.
const texts = process.argv[3] === "again" ? JSON.parse(readFileSync("data/raw/again.json", "utf8")).flatMap(sentences) : [...whole];
const left = [...new Set<string>(texts)].filter((s) => !done.has(s)), total = left.length;
const words = (a: string[]) => a.reduce((n, s) => n + s.split(/\s+/).length, 0);
console.log(`${total} texts left, ${words(left)} words, ${done.size} already done`);
if (!total) process.exit();

const page = `<!doctype html><meta charset=utf-8><title>Tłumaczenie książki</title><body style="font:20px system-ui;padding:3rem"><h1>Tłumaczenie książki</h1><p id=s>Zaczynam…</p><p>Zostaw tę kartę otwartą, najlepiej na wierzchu.</p><button id=b hidden style="font:inherit;padding:1rem 2rem">Kliknij, żeby zacząć</button><script type=module>
const post = (x) => fetch("/done", { method: "POST", body: JSON.stringify(x) }).then((r) => r.json());
const go = async () => {
  b.hidden = true;
  const tr = await Translator.create({ sourceLanguage: "en", targetLanguage: "${to}" });
  let next = await post([]);
  while (next.texts.length) { const rows = []; for (const t of next.texts) rows.push([t, await tr.translate(t)]); next = await post(rows); s.textContent = "Zostało " + next.left + " z ${total}"; document.title = Math.round(100 - next.left * 100 / ${total}) + "% tłumaczenia"; }
  s.textContent = "Koniec, kartę można zamknąć."; document.title = "Gotowe";
};
const run = () => go().catch((e) => { b.hidden = false; s.textContent = "Potrzebne kliknięcie: " + e; fetch("/error", { method: "POST", body: String(e) }); });
b.onclick = run; run();
</script>`;
let sent: string[] = [], at = Date.now();
createServer((q, r) => {
  if (q.method !== "POST") return void r.writeHead(200, { "content-type": "text/html" }).end(page);
  let body = ""; q.setEncoding("utf8");
  q.on("data", (d) => (body += d)).on("end", () => {
    if (q.url === "/error") { console.log(body); return void r.end("{}"); }
    const rows: [string, string][] = JSON.parse(body).filter(([t]: [string]) => !done.has(t));
    if (rows.length) appendFileSync(out, rows.map((x) => JSON.stringify(x)).join("\n") + "\n");
    for (const [t] of rows) done.add(t);
    sent = left.filter((t) => !done.has(t));
    if (Date.now() - at > 60_000) { at = Date.now(); console.log(`${sent.length} left`); }
    r.end(JSON.stringify({ texts: sent.slice(0, 200), left: sent.length }));
    if (!sent.length) { console.log("done"); setTimeout(() => process.exit(), 500); }
  });
}).listen(5195, "localhost", () => console.log("open http://localhost:5195 in Chrome"));
