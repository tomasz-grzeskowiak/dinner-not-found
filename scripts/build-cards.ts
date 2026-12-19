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
const cards = Object.entries(CHOSEN).flatMap(([file, numbers]) => numbers.map((n) => {
  const { fridge, tries } = read("trial/wild/" + file).results[n - 1], text: string = tries.at(-1).text.trim(), card = readCard(text, fridge, book), bad = check(card, fridge, book, amounts);
  if (bad.length) throw new Error(`${file} ${n}, ${card.title}: ${bad.join(" ")}`);
  return { fridge, text };
}));
writeFileSync("public/data/cards.json", JSON.stringify({ dealt: "2026-12-19", chrome: 159, cards }, null, 1) + "\n");
console.log(cards.length, "cards");
