# Ingredient trial: result (19 December 2026)

**Question:** can the page read a sentence such as "I have eggs, half a courgette and the rest of the feta"?

**Answer: mostly, but not well enough to rely on free sentences alone.** On new sentences the dictionary got 24 of 30 right. The limit was 27.

A sentence counts only if every ingredient is found and nothing is added.

| Set | Sentences | Dictionary, first run | Dictionary, after fixes | Fixed dictionary + small model |
|---|---|---|---|---|
| 1. First set, written before the dictionary | 30 | 30 | 30 | 30 |
| 2. Harder set, written before its first run | 24 | 16 | 24 (not proof: fixed on this set) | 23 |
| 3. New set, written after the fixes, run once | 30 | - | **24** | 26 |

Before the fixes, the small model made sets 1 and 2 worse: 29 of 30 and 15 of 24.

## What the mistakes look like

On set 3 the dictionary found 91 of 97 ingredients and added nothing that was not there. All six mistakes were missing words: hollandaise, pak choi, dumpling wrappers, croissants, "masełko" and "przecier".

## The small model

`multilingual-e5-small`, threshold 0.93, chosen on separate words (`trial/calibration.json`). It compares spelling as much as meaning: in calibration it matched "sirloin" with syrup. It helped with two sentences on set 3, still below the limit, and would add about 130 MB to the page. The dictionary is 18 KB compressed. **Not used.**

## Real recipes

96% of 3,422 ingredient lines in 433 Public Domain Recipes contain at least one known ingredient. The dictionary was not built from them. This shows how many lines it covers, not that every match is right.

## What follows

As planned for a failed trial: suggestions while typing. The sentence box can stay as a shortcut, because nothing wrong was added on set 3 (before the fixes, set 2 had 9 wrong additions), but the page must show the list it understood, let you correct it, and name the words it did not know.

## Limits of this trial

- The sentences and the dictionary have the same author. Sentences from other people would be a fairer test.
- Set 3 was not used for any fix before its score was written down. Its missing words were added afterwards, so running it now gives 30 of 30. That only shows that nothing broke. **The result of this trial is 24 of 30.**

## Repeat it

```
python scripts/fetch_recipes.py
python scripts/fetch_polish_names.py
python scripts/build_dictionary.py
node trial/run.ts trial/fresh.json
node trial/coverage.ts
```

First-run results, with the first version of the parser and the dictionary, are in `trial/first/`.

The model is not part of the project. To repeat its runs, install `@huggingface/transformers`, put `multilingual-e5-small` in `models/`, and run `node trial/run_model.ts 0.93 trial/fresh.json`.

# Wild card, first trial: result (19 December 2026)

**Question:** can the AI built into Chrome invent one serious dish from your fridge, and can a program tell a good one from a bad one?

**Answer: not yet. 20 of 30 fridges got a dish that passed the check within two tries. The limit was 24.** The speed is good enough, and most rejections were mistakes of the check, not of the AI.

| Limit, written before the trial | Result | |
|---|---|---|
| The check catches all 20 planted mistakes | 20 of 20 | reached |
| At least 24 of 30 fridges get a dish that passes | **20 of 30** | **not reached** |
| At most 3 passed dishes have a mistake that would spoil them | 2 found by reading all 20 | reached |

| Fridges | Passed | On the first try |
|---|---|---|
| Easy | 5 of 10 | 4 |
| Ordinary | 7 of 10 | 6 |
| Awkward | 8 of 10 | 6 |

**Waiting time:** 7.9 s for a typical answer, 21.5 s for the slowest. With the second try, 12.4 s for a typical fridge and 32 s for the slowest. Measured in Chrome 159 on one laptop with an RTX 4070 graphics card. Other computers were not measured.

## The 10 rejected dishes

**Seven were rejected by mistake.** Reading them showed nothing that would spoil the dish:

- "Mince the garlic" was read as minced meat (2 dishes)
- "the chicken should reach 74°C inside" was read as the oven temperature (2)
- "stir until a smooth cream forms" was read as the ingredient cream (1)
- "½ tsp" was read as no amount, although "1/2" works (1)
- "5 minutes, until cooked through. Add the corn, 3-4 minutes more" counted only the last minutes (1)

**Three had a real mistake:** raw egg in a cold cream sauce, coconut milk made from a coconut, and sugar that is listed but never used.

Counting those seven as passed would give 27, but that is not a result: it is known only after seeing these 30 fridges.

## Mistakes the check let through

- **Mackerel and Cucumber Salad:** the mackerel is never cooked. Mackerel was missing from the list of foods that need heat.
- **Tuna and Bean Salad:** the beans are rinsed and drained, but never reach the bowl. The check does not look for that.

One more is on the edge: the Lentil and Sausage Bowl lists 100 ml of water, but tells you to cover the lentils by 2 cm. Counting it would make 3, still within the limit.

## What changed during practice

On 8 separate practice fridges, before the first run on the 30:

- The model first filled in a fixed form, which took 31 to 111 s per answer. Now it writes a short plain text and the program reads it.
- Several rules were loosened because they rejected good dishes. After each change the check still caught 20 of 20 planted mistakes.

## Limits of this trial

- The dishes were read, not cooked. The fridges, the check and the reading all come from the same author.
- The fridges were written before any model run (`trial/wild/fridges.sha256`). The trial ran once, and `trial.json` records which versions of the prompt and the check it used.
- These 30 fridges are now known. A better check needs 30 new ones, see the second trial below. **The result of this trial is 20 of 30.**

## Repeat it

```
node trial/wild/check.ts
node trial/wild/recheck.ts trial.json trial2.json
node trial/wild/run.ts practice
```

The last one needs desktop Chrome with its built-in model, and http://localhost:5193/ open.

# Wild card, second trial: result (19 December 2026)

**Question:** does the same AI reach the limits when the check makes fewer mistakes?

**Answer: yes. 25 of 30 new fridges got a dish that passed the check within two tries. The limit was 24.**

The instructions for the AI and the limits stayed the same. Only the check changed.

| Limit, the same as in the first trial | First trial | Second trial | |
|---|---|---|---|
| The check catches all 20 planted mistakes | 20 of 20 | 20 of 20, and 12 of 12 new ones | reached |
| At least 24 of 30 fridges get a dish that passes | 20 of 30 | **25 of 30** | **reached** |
| At most 3 passed dishes have a mistake that would spoil them | 2 | 2 found by reading all 25 | reached |

| Fridges | Passed | On the first try |
|---|---|---|
| Easy | 8 of 10 | 7 |
| Ordinary | 9 of 10 | 6 |
| Awkward | 8 of 10 | 7 |

**Waiting time:** 6.9 s for a typical answer, 27.3 s for the slowest. With the second try, 11.1 s for a typical fridge and 32.9 s for the slowest. Same laptop and the same Chrome as before.

## What changed in the check

- The wrong rejections listed above were fixed, for example "mince" and the temperature inside the meat.
- More foods need heat: mackerel, sardine, herring and other fish, but also quinoa, barley and eggplant. Canned, smoked or cooked food is let through if the ingredient list says so.
- Two new rules: food that is prepared but never added to the dish, and too little water for rice or lentils.
- 6 good and 12 broken dishes were added to `check.ts`, written as plain text. All 18 are judged correctly.

## The 5 rejected dishes

- **Wrongly rejected, 2:** a pork roast, because the program did not see that the potatoes are in the same dish, and a sardine salad, because the word "tin" was in a step and not in the ingredient list.
- **Rightly rejected, 2:** an egg stirred into a sauce off the heat, and herring that is neither cooked nor called canned.
- **A small thing, 1:** oil that is listed but never used.

## Mistakes the check let through

- **Duck and Cherry Barley Bowl:** 20 minutes and 200 ml of water are too little for 100 g of barley. It would stay hard.
- **Rhubarb and Pork with Oats:** 300 g of rhubarb with nothing sweet. It would be very sour.

Smaller things, not counted: 200 ml of water makes 100 g of couscous too wet, and many dishes use two kinds of oil for no reason.

## Limits of this trial

- The result is one dish above the limit. With other fridges it could be a little lower or higher.
- The new fridges were written down before the check was changed (`trial/wild/fridges2.sha256`), but by the same author, who knew them while changing it. Fridges from other people would be a fairer test.
- The dishes were read, not cooked.
- It ran once, on one laptop. **The result of this trial is 25 of 30.**

## After the trial

Four rules changed before the cards went on the page: the two wrong rejections above are fixed, barley now needs 25 minutes, and "cook the rice according to package directions" counts as cooked. The check now passes 9 of 9 good and catches 15 of 15 broken plain texts. The versions used in the two trials are kept in `trial/wild/versions/`.

# Translating recipes into Polish

20 December 2026, the translator built into Chrome 159, on one laptop. Each sample is 200 random recipes, about 3,100 pieces of text.

| | First sample, text as it is | First sample, units written out | Second sample, 200 other recipes |
|---|---|---|---|
| Lines with a number or a unit | 1,896 | 1,896 | 1,841 |
| Lines that the check holds back | 140 | 55 | 9 |
| Teaspoon lines that lost the teaspoon | 39 of 208 | 0 of 208 | 1 of 216 |

- **What went wrong:** "tsp" became a tablespoon, "¾" disappeared ("¾ cup water" became "a cup of water"), and "1 dash of salt" became "1 tablespoon of salt".
- **What changed between the samples:** ¾ is written as 3/4 and "dash" as "pinch". A wooden spoon no longer looks like a tablespoon to the check. The two samples are therefore not the same test.
- **Most of the 9 lines held back in the second sample were right.** For example, "pound the ginger" is not a weight.
- I read 60 of the accepted lines with amounts. All the amounts were right, but one food was not: "smelt", a fish, became "it smells".
- **The check compares numbers and units only.** It does not know if the food or the instruction is right.
- It took 67 seconds for 34,000 words.

## The whole book (25 December 2026)

After the samples, the whole book was translated in advance, on the same laptop, so that Polish works in every browser and on phones.

- **63,040 different pieces of text, 813,197 words.** Kitchen words were put in plain English first by 57 rules, for example "refrigerate" as "keep in the refrigerator", because the translator had made it "freeze".
- **A text failing the check is tried again sentence by sentence.** A text that came back in English, or with one sentence still in English, counts as failed too. Then the same text with or without its full stop is tried.
- **A new mistake turned up while reading the result:** "12 fl oz" came back as "12 l oz", and the check did not see it, because "fl oz" was not written out. Now it is, and those 74 lines were translated again.
- **Result:** of 79,755 lines in the recipes, 454 stay in English (0.6%). 3,675 of 4,078 recipes are fully in Polish.
- **Titles were reviewed one by one** with AI help, because they appear on the main page. 3,081 of 4,859 were rewritten, mostly names that the translator took word for word ("Monkey Bread", "Rhubarb Fool") and dishes from other languages that it changed.
- **Nobody has read all the recipes in Polish.** The check knows numbers and units only, so wrong foods and clumsy sentences remain.

Repeat it: `node scripts/translate.ts pl` and open http://localhost:5195 in Chrome, then `node scripts/translate.ts pl again` the same way, then `node scripts/build-polish.ts`.
