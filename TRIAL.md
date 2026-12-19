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
