// Checks saved cards again, after a change to the check. node trial/wild/recheck.ts practice.json
import { readFileSync } from "node:fs";
import { check, closest, readCard } from "../../src/card.ts";
import { makeBook } from "../../src/data.ts";
const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")), data = "../../public/data/";
const book = makeBook(read(data + "ingredients.json"), read(data + "index.json")), amounts = read(data + "amounts.json");
for (const { fridge, tries } of process.argv.slice(2).flatMap((p) => read(p).results)) for (const t of tries) {
  const card = t.text ? readCard(t.text, fridge, book) : t.card;
  const bad = card ? check(card, fridge, book, amounts) : t.problems;
  console.log(bad.length ? "FAIL" : "ok  ", t.seconds + " s |", card?.title ?? "-", "| like", card && closest(card, book)?.title, "|", bad.join(" "));
}
