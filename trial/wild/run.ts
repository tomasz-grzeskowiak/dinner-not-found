// Part 2 of the trial. Serves page.html, which has to be open in Chrome, hands it one fridge at a time and checks what comes back.
// node trial/wild/run.ts practice | trial
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { check, form, type Card } from "../../src/card.ts";
import { makeBook } from "../../src/data.ts";
import { again, ask, SYSTEM } from "./prompt.ts";

const here = (p: string) => new URL(p, import.meta.url), read = (p: string) => JSON.parse(readFileSync(here(p), "utf8")), data = "../../public/data/";
const book = makeBook(read(data + "ingredients.json"), read(data + "index.json")), amounts = read(data + "amounts.json"), sets = read("fridges.json");
const mode = process.argv[2] === "trial" ? "trial" : "practice", out = here(`${mode}.json`), PORT = 5193;
if (mode === "trial" && existsSync(out)) { console.error("trial.json exists: the first score is kept."); process.exit(1); }
const fridges: { group: string; fridge: string[] }[] = (mode === "trial" ? ["easy", "ordinary", "awkward"] : ["practice"]).flatMap((group) => sets[group].map((fridge: string[]) => ({ group, fridge })));

type Answer = { id: number; text: string; error: string; seconds: number };
let agent = "", next = 0, job: object | null = null, last: object | null = null, // last: handed out, not answered yet
  done: (a: Answer) => void = () => {}, id = 0;
const server = createServer(async (req, res) => {
  const reply = (code: number, body: string, type = "application/json") => { res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" }); res.end(body); };
  if (req.headers.host !== `localhost:${PORT}`) return reply(403, "{}");
  if (req.method === "GET" && req.url === "/") return reply(200, readFileSync(here("page.html"), "utf8"), "text/html; charset=utf-8");
  if (req.method === "GET" && req.url === "/job") { for (let i = 0; i < 100 && !job; i++) await new Promise((r) => setTimeout(r, 200)); const j = job; job = null; return reply(200, JSON.stringify(j ?? {})); }
  if (req.method === "POST" && req.url === "/answer" && req.headers["content-type"] === "application/json") {
    let body = ""; for await (const c of req) body += c;
    const a = JSON.parse(body); reply(200, "{}");
    if (a.hello) { job = last; agent = a.agent ?? agent; console.log("page:", a.hello, a.agent ?? ""); } else if (a.id === id) done(a);
    return;
  }
  reply(404, "{}");
}).listen(PORT, "localhost", () => console.log(`open http://localhost:${PORT}/ in Chrome (${mode}, ${fridges.length} fridges)`));

const prompt = (session: string, text: string, schema: object) => new Promise<Answer>((ok) => { done = (a) => { last = null; ok(a); }; last = job = { id: ++id, session, system: SYSTEM, text, schema }; });
const results: object[] = []; let passed = 0;
for (const { group, fridge } of fridges) {
  const tries: { card?: Card; raw?: string; problems: string[]; seconds: number }[] = [], session = `${mode}-${++next}`;
  while (tries.length < 2 && !(tries.length && !tries.at(-1)!.problems.length)) {
    const a = await prompt(session, tries.length ? again(tries[0].problems) : ask(fridge), form(fridge)); let card: Card | undefined;
    try { card = JSON.parse(a.text); } catch { /* reported below */ }
    tries.push({ card, raw: card ? undefined : a.text, problems: card ? check(card, fridge, book, amounts) : [a.error || "The form is not complete."], seconds: Math.round(a.seconds * 10) / 10 });
  }
  const ok = !tries.at(-1)!.problems.length; if (ok) passed++;
  results.push({ group, fridge, ok, tries });
  console.log(ok ? "ok  " : "FAIL", `${tries.length} tries, ${tries.map((t) => t.seconds + " s").join(" + ")} |`, fridge.join(", "), "|", tries.at(-1)!.card?.title ?? "-", "|", tries.flatMap((t, i) => t.problems.map((p) => `[${i + 1}] ${p}`)).join(" "));
  writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), agent, passed, of: results.length, results }, null, 1));
}
console.log(`${passed} of ${fridges.length} passed`); server.close(); process.exit();
