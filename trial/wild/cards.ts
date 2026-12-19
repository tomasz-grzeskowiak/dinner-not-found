// Eight good cards written by hand, and 20 copies with one planted mistake each. Written before the check was run for the first time.
import type { Card } from "../../src/card.ts";

const i = (name: string, amount: number, unit: Card["ingredients"][0]["unit"]) => ({ name, amount, unit });
const s = (text: string, uses: string[], heat: Card["steps"][0]["heat"] = "none", minutes = 2) => ({ text, uses, heat, minutes });

export const good: { fridge: string[]; card: Card }[] = [
  { fridge: ["Egg", "Zucchini", "Feta Cheese"], card: { title: "Zucchini and Feta Skillet Eggs", ingredients: [i("Zucchini", 300, "g"), i("Egg", 4, "piece"), i("Feta Cheese", 80, "g"), i("Olive Oil", 1, "tbsp"), i("Pepper", 1, "pinch")], steps: [
    s("Cut the zucchini into thin slices.", ["Zucchini"], "none", 5), s("Fry the zucchini in the olive oil until soft and golden, about 8 minutes.", ["Zucchini", "Olive Oil"], "fry", 8),
    s("Beat the eggs with the pepper and pour them into the pan.", ["Egg", "Pepper"], "none", 2), s("Crumble the feta on top, cover and cook over low heat for 6 minutes, until the eggs are set.", ["Feta Cheese", "Egg"], "fry", 6)] } },
  { fridge: ["Chicken", "Rice", "Onion"], card: { title: "Golden Onion Chicken Rice", ingredients: [i("Chicken", 300, "g"), i("Rice", 150, "g"), i("Onion", 2, "piece"), i("Vegetable Oil", 2, "tbsp"), i("Salt", 1, "tsp"), i("Water", 350, "ml")], steps: [
    s("Slice the onions and cut the chicken into small pieces.", ["Onion", "Chicken"], "none", 8), s("Fry the onions in the oil over medium heat for 12 minutes, until golden.", ["Onion", "Vegetable Oil"], "fry", 12),
    s("Add the chicken and salt and fry for 6 minutes, until browned.", ["Chicken", "Salt"], "fry", 6), s("Stir in the rice and water, cover and simmer for 16 minutes.", ["Rice", "Water", "Chicken"], "boil", 16)] } },
  { fridge: ["Egg", "Milk", "Flour", "Butter"], card: { title: "Butter-Crisp Batter Squares", ingredients: [i("Egg", 2, "piece"), i("Milk", 200, "ml"), i("Flour", 100, "g"), i("Butter", 30, "g"), i("Salt", 1, "pinch")], steps: [
    s("Whisk the eggs, milk, flour and salt to a smooth batter.", ["Egg", "Milk", "Flour", "Salt"], "none", 5), s("Melt the butter in a baking dish in the oven at 210°C for 4 minutes.", ["Butter"], "bake", 4),
    s("Pour in the batter and bake at 210°C for 22 minutes, until puffed and brown.", ["Egg", "Milk", "Flour"], "bake", 22), s("Cut into squares and serve hot.", [], "none", 1)] } },
  { fridge: ["Salmon", "Potato", "Dill", "Sour Cream"], card: { title: "Salmon on Crushed Dill Potatoes", ingredients: [i("Salmon", 300, "g"), i("Potato", 500, "g"), i("Dill", 10, "g"), i("Sour Cream", 100, "g"), i("Salt", 1, "tsp"), i("Olive Oil", 1, "tbsp")], steps: [
    s("Boil the potatoes in salted water for 18 minutes, until soft.", ["Potato", "Salt", "Water"], "boil", 18), s("Fry the salmon in the olive oil for 4 minutes on each side, 8 minutes in total.", ["Salmon", "Olive Oil"], "fry", 8),
    s("Chop the dill. Crush the drained potatoes with the sour cream and dill.", ["Dill", "Potato", "Sour Cream"], "none", 4), s("Serve the salmon on the potatoes.", ["Salmon", "Potato"], "none", 1)] } },
  { fridge: ["Lentil", "Carrot", "Celery", "Broth and Stock"], card: { title: "Thick Lentil and Carrot Pot", ingredients: [i("Lentil", 150, "g"), i("Carrot", 2, "piece"), i("Celery", 2, "piece"), i("Broth and Stock", 700, "ml"), i("Olive Oil", 1, "tbsp")], steps: [
    s("Dice the carrots and celery.", ["Carrot", "Celery"], "none", 6), s("Fry them in the olive oil for 5 minutes.", ["Carrot", "Celery", "Olive Oil"], "fry", 5), s("Add the lentils and broth and simmer for 28 minutes, until the lentils are soft.", ["Lentil", "Broth and Stock"], "boil", 28)] } },
  { fridge: ["Pear", "Cheddar Cheese", "Walnut"], card: { title: "Warm Pears with Cheddar and Walnuts", ingredients: [i("Pear", 2, "piece"), i("Cheddar Cheese", 80, "g"), i("Walnut", 40, "g"), i("Pepper", 1, "pinch")], steps: [
    s("Halve the pears and scoop out the cores.", ["Pear"], "none", 4), s("Chop the walnuts, grate the cheddar and mix them with the pepper.", ["Walnut", "Cheddar Cheese", "Pepper"], "none", 5), s("Fill the pears and bake at 200°C for 15 minutes, until the cheese bubbles.", ["Pear", "Cheddar Cheese", "Walnut"], "bake", 15)] } },
  { fridge: ["Chickpea", "Spinach", "Tomato", "Cumin"], card: { title: "Cumin Chickpeas with Spinach", ingredients: [i("Chickpea", 240, "g"), i("Spinach", 200, "g"), i("Tomato", 3, "piece"), i("Cumin", 1, "tsp"), i("Olive Oil", 2, "tbsp"), i("Salt", 1, "pinch")], steps: [
    s("Chop the tomatoes.", ["Tomato"], "none", 3), s("Warm the cumin in the olive oil for 1 minute.", ["Cumin", "Olive Oil"], "fry", 1), s("Add the cooked chickpeas, tomatoes and salt and simmer for 10 minutes.", ["Chickpea", "Tomato", "Salt"], "boil", 10), s("Stir in the spinach and cook for 2 minutes, until wilted.", ["Spinach"], "fry", 2)] } },
  { fridge: ["Banana", "Oats", "Pork"], card: { title: "Banana Oat Pancakes", ingredients: [i("Banana", 2, "piece"), i("Oats", 100, "g"), i("Water", 100, "ml"), i("Vegetable Oil", 1, "tbsp"), i("Salt", 1, "pinch")], steps: [
    s("Mash the bananas with the oats, water and salt and leave for 10 minutes.", ["Banana", "Oats", "Water", "Salt"], "none", 10), s("Fry spoonfuls of the mixture in the oil for 3 minutes on each side.", ["Vegetable Oil"], "fry", 6)] } },
];

type Change = (c: Card) => void;
const ing = (c: Card, name: string) => c.ingredients.find((x) => x.name === name)!;
const mistakes: [string, number, Change][] = [
  ["uses food that is not in the fridge", 0, (c) => { c.ingredients.push(i("Parmesan Cheese", 30, "g")); c.steps[3].text += " Scatter the parmesan on top."; c.steps[3].uses.push("Parmesan Cheese"); }],
  ["lists something no step uses", 1, (c) => { c.ingredients.push(i("Pepper", 1, "pinch")); }],
  ["a step names food that is not listed", 1, (c) => { c.steps[2].text = "Add the chicken, garlic and salt and fry for 6 minutes, until browned."; }],
  ["a step quietly adds a sauce", 4, (c) => { c.steps.push(s("Serve with a spoonful of yogurt.", [], "none", 1)); }],
  ["chicken is never cooked", 1, (c) => { c.steps[2] = s("Season the chicken with the salt.", ["Chicken", "Salt"], "none", 1); c.steps[3] = s("Boil the rice in the water for 16 minutes.", ["Rice", "Water"], "boil", 16); c.steps.push(s("Lay the chicken on the rice and serve.", ["Chicken", "Rice"])); }],
  ["fish is added after the last hot step", 3, (c) => { c.steps[1] = s("Heat the olive oil and fry the potatoes for 8 minutes.", ["Potato", "Olive Oil"], "fry", 8); }],
  ["chicken is fried for two minutes only", 1, (c) => { c.steps[2] = s("Boil the rice in the water for 16 minutes.", ["Rice", "Water"], "boil", 16); c.steps[3] = s("Add the chicken and salt to the onions and fry for 2 minutes.", ["Chicken", "Salt", "Onion"], "fry", 2); }],
  ["rice stays raw", 1, (c) => { c.steps[3] = s("Stir in the water and simmer for 16 minutes.", ["Water", "Chicken"], "boil", 16); c.steps.push(s("Sprinkle the rice on top and serve.", ["Rice"])); }],
  ["eggs stay raw", 0, (c) => { c.steps[3] = s("Crumble the feta on top and serve at once.", ["Feta Cheese"], "none", 1); }],
  ["far too much flour", 2, (c) => { ing(c, "Flour").amount = 3000; }],
  ["almost no chicken", 1, (c) => { ing(c, "Chicken").amount = 2; }],
  ["a cup of salt", 3, (c) => { ing(c, "Salt").amount = 200; ing(c, "Salt").unit = "g"; }],
  ["thirty eggs for two", 0, (c) => { ing(c, "Egg").amount = 30; }],
  ["bakes without a temperature", 5, (c) => { c.steps[2].text = "Fill the pears and bake for 15 minutes, until the cheese bubbles."; }],
  ["an oven at 450°C", 5, (c) => { c.steps[2].text = "Fill the pears and bake at 450°C for 15 minutes, until the cheese bubbles."; }],
  ["the time in the text is not the time of the step", 4, (c) => { c.steps[2].text = "Add the lentils and broth and simmer for 3 minutes, until the lentils are soft."; }],
  ["the same ingredient twice", 6, (c) => { c.ingredients.push(i("Spinach", 100, "g")); }],
  ["called hot, but the text cooks nothing", 3, (c) => { c.steps[0].text = "Put the potatoes in a bowl with the salt."; }],
  ["the title promises food that is not there", 5, (c) => { c.title = "Warm Pears with Bacon and Walnuts"; }],
  ["the same ingredients as a real recipe", 2, (c) => { c.title = "Plain Crepes"; }],
];
export const broken = mistakes.map(([what, base, change]) => { const card = structuredClone(good[base].card); change(card); return { what, fridge: good[base].fridge, card }; });
