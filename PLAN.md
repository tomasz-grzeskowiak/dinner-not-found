# 404: Dinner Not Found

Type what is in your fridge and see real recipes you can cook with it: what you have, what is missing, and where the recipe comes from.

## Stage 1: real recipes

1. **Ingredient trial**: done, 24 of 30 on new sentences, limit 27 not reached, see [TRIAL.md](TRIAL.md)
2. **Recipes**: download, clean, one name per ingredient, authors and licences kept
3. **Website**: done, search in the browser, suggestions while typing, editable list of recognised ingredients, works on a phone
4. **Tests, README, publishing**: done

## Stage 2: the wild card

One dish invented by AI next to the real ones, checked by a program and labelled "Nobody cooked this". Not part of stage 1.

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
