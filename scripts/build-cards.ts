// Saved wild cards for public/data/cards.json. They come from the practice rounds and the two trials, word for word.
// Every dish was read before it got a place here. Left out: dishes that pass the check but are too sour, too wet, misnamed or simply odd.
import { readFileSync, writeFileSync } from "node:fs";
import { check, readCard } from "../src/card.ts";
import { makeBook } from "../src/data.ts";

const CHOSEN: Record<string, number[]> = { // numbers of the fridges in each file, from 1
  "practice/2-text.json": [1, 2, 4, 5, 6, 7],
  "trial.json": [1, 2, 3, 4, 5, 6, 9, 10, 13, 15, 17, 18, 19, 21, 23, 25, 26, 28, 29],
  "trial2.json": [1, 2, 3, 4, 5, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 22, 24, 25, 28, 29],
};
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const book = makeBook(read("public/data/ingredients.json"), read("public/data/index.json")), amounts = read("public/data/amounts.json");
const polish = readFileSync("data/cards_pl.txt", "utf8").replace(/\r/g, "").split(/^#\d+ /m).slice(1).map((b) => {
  const [en, title, ...rest] = b.trim().split("\n");
  return { en, title, lines: rest.filter((l) => l.startsWith("- ")).map((l) => l.slice(2)), steps: rest.filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, "")) };
});
/** The same numbers in both languages, so no amount or time gets lost. "1 tbsp" may become "łyżka", and 1 inch is 2.5 cm. */
const numbers = (s: string) => (s.replace("1-inch", "2.5 cm").match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", ".")).filter((n) => n !== "1");
const cards = Object.entries(CHOSEN).flatMap(([file, numbers]) => numbers.map((n) => {
  const { fridge, tries } = read("trial/wild/" + file).results[n - 1], text: string = tries.at(-1).text.trim(), card = readCard(text, fridge, book), bad = check(card, fridge, book, amounts);
  if (bad.length) throw new Error(`${file} ${n}, ${card.title}: ${bad.join(" ")}`);
  return { fridge, text, steps: card.steps.map((s) => s.text), said: card.ingredients.map((x) => x.said), title: card.title };
})).map(({ fridge, text, steps, said, title }, i) => {
  const { en, ...pl } = polish[i] ?? {};
  if (en !== title || pl.steps?.length !== steps.length || pl.lines?.length !== said.length) throw new Error(`data/cards_pl.txt ${i} does not match ${title}`);
  [...said, ...steps].forEach((s, n) => {
    const mine = numbers([...pl.lines, ...pl.steps][n]), lost = numbers(s).filter((x) => !mine.includes(x)), extra = mine.filter((x) => !numbers(s).includes(x));
    if (lost.length || extra.length) throw new Error(`${title}: numbers differ. English: ${s} Polish: ${[...pl.lines, ...pl.steps][n]}`);
  });
  return { fridge, text, pl };
});
writeFileSync("public/data/cards.json", JSON.stringify({ dealt: "2026-12-19", chrome: 159, cards }) + "\n");
console.log(cards.length, "cards");
