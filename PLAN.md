# 404: Dinner Not Found

Type what is in your fridge and see real recipes you can cook with it: what you have, what is missing, and where the recipe comes from.

## Stage 1: real recipes

1. **Ingredient trial**: done, 24 of 30 on new sentences, limit 27 not reached, see [TRIAL.md](TRIAL.md)
2. **Recipes**: download, clean, one name per ingredient, authors and licences kept
3. **Website**: done, search in the browser, suggestions while typing, editable list of recognised ingredients, works on a phone
4. **Tests, README, publishing**: done

## Stage 2: the wild card

One dish invented by AI for the visitor's own fridge, checked by a program and labelled "Nobody cooked this". A normal, serious recipe: no jokes, no strange food on purpose.

### Decisions

| Question | Choice |
|---|---|
| What everybody sees | Saved cards, dealt ahead of time by the AI in Chrome and labelled "Dealt earlier". They work in every browser and on a phone |
| Live cards | An extra for visitors whose Chrome has the model (Prompt API, Gemini Nano). No server, no key, the fridge never leaves the computer |
| When it appears | After a click on "Deal the wild card", below the real recipes. It opens in the place of a recipe, never mixed with them |
| Style | Serious and cookable |
| Cooking the dishes | Maybe later. A place for a "Cooked once" note is prepared, the site does not wait for it |

### Who can deal a live card

Chrome 148 or newer on a computer (Windows, macOS, Linux, Chromebook Plus), 22 GB of free disk space, and either more than 4 GB of graphics memory or 16 GB of RAM ([Chrome docs](https://developer.chrome.com/docs/ai/prompt-api)). It does not work on phones, and Firefox and Safari do not have it. That is why the saved cards come first: many visitors would otherwise see nothing.

- **Chrome has the model**: the saved card opens at once, and one more click invents a new one
- **Chrome can download it**: the page first says that the download is several GB, and starts only after a second click
- **Any other browser**: the page says so in one sentence and shows only the saved cards

Polish input works, because ingredients are turned into English names before the model sees them. The card itself is in English, like the rest of the page.

### How a card is made

1. The program passes on the recognised ingredients and the staples (salt, pepper, oil, water)
2. The model fills in a form instead of writing free text: title, servings, ingredients with amounts, steps. Each step names the ingredients it uses. The form allows only ingredients from the list, so nothing can be added to it
3. The program checks the form. If it fails, the model gets one more try with the mistake named
4. If it fails again, the page says "The card was blank" and offers another deal. A failed dish is never shown

### What the program checks

- Every listed ingredient is used in a step, and every food named in a step is listed
- Amounts are within the range that real recipes in this book use
- Raw meat, fish and eggs go through a step with heat
- The dish is not a real recipe again: the same ingredients under a similar name. The closest real recipe is linked on the card

Safe cooking temperatures are fixed text from the [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling), never written by the model. The card also says what a program cannot check: taste.

Why a form: a simple check of free text rejected 354 of 500 real recipes from this book, because "serve with rice" names food that is not on the list, and "mix all ingredients" names none.

Changed during practice: filling in the form took the model 31 to 111 s. It now writes a short text with fixed lines, and the program turns that into the form.

### Trial before building

Question: can the model in Chrome make dishes that pass the check and make sense?

1. **The check itself**: 20 dishes with one planted mistake each. It has to catch all 20. **Done: 20 of 20 on the first run.** It also wrongly rejected 2 of 8 good cards. After a fix it accepts all 8 and still catches 20. The cards and the check have the same author, so the dishes from the model are the harder test
2. **The model**: 30 fridges (10 easy, 10 ordinary, 10 awkward), written **before** the first run, two tries each
   - **Limit: 24 of 30** fridges get a dish that passes the check
   - All passed dishes are then read. **Limit: at most 3** with a mistake that would spoil the dish
   - Waiting time is measured and reported
3. The first score is kept. The Chrome version is written down, because Chrome updates the model by itself

If it fails: the AI writes about 40 dish patterns ahead of time ("vegetable + egg + cheese, baked") and the program fills them from the fridge. In a rough count, 9 simple patterns fitted 63 of the 84 fridges from the ingredient trial, while 400 fixed dishes fitted about a third. This version works in every browser.

### Steps

1. The check and its 20 planted mistakes: done, `node trial/wild/check.ts`
2. Trial with the model: done. First trial: 20 of 30, limit 24 not reached. Second trial with a corrected check and 30 new fridges: 25 of 30, limit reached, see [TRIAL.md](TRIAL.md)
3. The saved cards on the page: done, 45 cards, `node scripts/build-cards.ts`
4. Live cards: done, with the download question, waiting and the blank card. Checked in a real Chrome with `node trial/wild/live.ts`
5. Tests and README: done

Left out on purpose: other browsers' models, a server with a paid model, more recipes.

## Look

- The index at the back of a cookbook: ingredients with dishes under them, and what is missing where the page number would be
- A recipe is two columns: narrow for ingredients, wide for steps
- White paper, dark green text, yellow highlighter on what you have
- When nothing matches, the page turns into a browser error: "This dinner can't be reached", `ERR_NO_FLOUR`, and a "Reload fridge" button

## Ingredient trial

Question: can the page understand a sentence such as "I have eggs, half a courgette and the rest of the feta"?

- 30 sentences, 15 in English and 15 in Polish, written with their correct answers **before** the first run
- A sentence passes only if every ingredient is found and nothing is added
- **Limit to pass: 27 of 30**
- Compared: (A) dictionary only, (B) dictionary plus a small language model in the browser (`multilingual-e5-small`)
- The simplest variant that reaches the limit wins
- The first score of each variant is kept. If a variant is improved after seeing the mistakes, the new score is reported as such, and it is checked on new sentences

If neither passes: suggestions while typing instead of free sentences.

## Sources

| Source | Licence |
|---|---|
| Wikibooks Cookbook | CC BY-SA 4.0 |
| Public Domain Recipes | Unlicense |
| Wikidata (Polish ingredient names) | CC0 |
