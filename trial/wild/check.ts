// Part 1 of the trial: does the check catch 20 planted mistakes, and does it let good cards through?
import { readFileSync } from "node:fs";
import { check, readCard } from "../../src/card.ts";
import { makeBook } from "../../src/data.ts";
import { broken, good } from "./cards.ts";
import { brokenTexts, goodTexts } from "./texts.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL("../../public/data/" + p, import.meta.url), "utf8"));
const book = makeBook(read("ingredients.json"), read("index.json")), amounts = read("amounts.json");
let passed = 0, caught = 0;
for (const { fridge, card } of good) { const bad = check(card, fridge, book, amounts); if (!bad.length) passed++; else console.log("GOOD CARD REJECTED", card.title, bad); }
for (const { what, fridge, card } of broken) { const bad = check(card, fridge, book, amounts); if (bad.length) caught++; console.log(bad.length ? "caught" : "MISSED", "|", what, "|", bad.join(" ")); }
console.log(`good cards passed: ${passed} of ${good.length}, planted mistakes caught: ${caught} of ${broken.length}`);

// Part 2, added after the first trial: the same question for plain text.
passed = caught = 0;
for (const { what, fridge, text } of goodTexts) { const bad = check(readCard(text, fridge, book), fridge, book, amounts); if (!bad.length) passed++; else console.log("GOOD TEXT REJECTED", what, bad); }
for (const { what, fridge, text } of brokenTexts) { const bad = check(readCard(text, fridge, book), fridge, book, amounts); if (bad.length) caught++; console.log(bad.length ? "caught" : "MISSED", "|", what, "|", bad.join(" ")); }
console.log(`good texts passed: ${passed} of ${goodTexts.length}, broken texts caught: ${caught} of ${brokenTexts.length}`);
