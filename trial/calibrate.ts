// Choose the model's threshold on separate words, never on the test sentences.
import { readFileSync, writeFileSync } from "node:fs";
import { loadModel } from "./embed.ts";
const FOOD: [string, string[]][] = [
  ["passata", ["Tomato", "Tomato Paste", "Tomato Sauce"]], ["scampi", ["Shrimp", "Lobster"]], ["pork mince", ["Pork"]], ["clementine", ["Orange"]], ["gnocchi", ["Pasta", "Potato"]],
  ["edamame", ["Soy Bean"]], ["streaky rashers", ["Bacon"]], ["sirloin", ["Beef"]], ["drumsticks", ["Chicken"]], ["ciabatta", ["Bread"]],
  ["polędwica", ["Beef", "Pork"]], ["mandarynki", ["Orange"]], ["makrela wędzona", ["Mackerel"]], ["oscypek", ["Cheese"]], ["fasolnik", ["Cowpea", "Common Bean"]],
  ["ciecierzyca konserwowa", ["Chickpea"]], ["indycze udziec", ["Turkey"]], ["kluski", ["Pasta", "Noodle"]], ["bataty pieczone", ["Sweet Potato"]], ["cykoria", ["Chicory"]]];
const OTHER = ["kitchen", "sunday", "hungry", "children", "quickly", "birthday", "neighbour", "expensive", "cheap", "train", "oven", "weekend", "recipe", "healthy", "guests",
  "kuchnia", "niedziela", "szybko", "dzieci", "goście", "tani", "pomysł", "garnek", "patelnia", "sobota", "promocja", "sklep", "zdrowe", "dieta", "wieczór"];
const items = JSON.parse(readFileSync("data/ingredients.json", "utf8"));
const names = items.flatMap((x: any) => [...x.en, ...x.pl].map((a: string) => [a, x.name]));
const embed = await loadModel();
console.time("embed dictionary"); const vec = await embed(names.map((n: any) => n[0])); console.timeEnd("embed dictionary");
const best = (v: Float32Array) => { let b = -1, k = 0; vec.forEach((w, i) => { let d = 0; for (let j = 0; j < v.length; j++) d += v[j] * w[j]; if (d > b) { b = d; k = i; } }); return { score: +b.toFixed(3), alias: names[k][0], name: names[k][1] }; };
const f = (await embed(FOOD.map((x) => x[0]))).map(best), o = (await embed(OTHER)).map(best);
const table = [];
for (let t = 0.84; t < 0.97; t += 0.01) table.push({ threshold: +t.toFixed(2), food_right: f.filter((x, i) => x.score >= t && FOOD[i][1].includes(x.name)).length, food_wrong: f.filter((x, i) => x.score >= t && !FOOD[i][1].includes(x.name)).length, other_taken_for_food: o.filter((x) => x.score >= t).length });
console.table(table);
FOOD.forEach((x, i) => console.log(x[0], "->", f[i].name, f[i].score, FOOD[i][1].includes(f[i].name) ? "" : "WRONG"));
console.log(OTHER.map((x, i) => `${x}->${o[i].name} ${o[i].score}`).join("; "));
writeFileSync("trial/calibration.json", JSON.stringify({ table, food: FOOD.map((x, i) => ({ word: x[0], ...f[i] })), other: OTHER.map((x, i) => ({ word: x, ...o[i] })) }, null, 1));
