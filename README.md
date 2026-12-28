# 404: Dinner not found

Type what is in your fridge and see real recipes you can cook with it: what you have, what is missing, and where each recipe comes from.

**Open it: [tomasz-grzeskowiak.github.io/dinner-not-found](https://tomasz-grzeskowiak.github.io/dinner-not-found/)**

![The page looks like the index of a cookbook: ingredients on the left with dishes under them, the open recipe on the right](docs/index.jpg)

It understands a list or a whole sentence, in English or Polish: "eggs, half a courgette and the rest of the feta", "mam jajka, mleko i trochę mąki".

The page is built like the index at the back of a cookbook. Where the page number would be, it says what you still need to buy. When nothing matches, the calm cookbook turns into a browser error. The joke is on top, the advice is real: it works out what you could add and how many dishes that would open.

![An error page: This dinner can't be reached. Mango took too long to become dinner. Try adding chicken](docs/error.jpg)

## How it works

Everything runs in your browser. There is no server and no account, and what you type is not sent anywhere. The real recipes use no AI at all. Only the wild card does.

1. **The recipes are prepared once.** Scripts download 4,078 recipes, clean the wiki markup and give every ingredient one name, so "scallions" and "spring onions" are the same thing.
2. **A dictionary reads your sentence.** It knows 783 ingredients, English and Polish word endings, and phrases such as "no onions" or "nie mam cebuli".
3. **The search compares your list with every recipe.** Dishes that use more of your food and need less shopping come first. At most two things can be missing, or three for an ingredient that has nothing better.
4. **You can correct it.** The page shows what it understood, names the words it did not know, and lets you remove anything.
5. **It remembers your last fridge.** The list is kept only in your browser, and "Forget it" deletes it.

## Does it understand sentences?

Mostly. That question was tested before the page was built, with a limit set in advance: 27 of 30 new sentences had to be read perfectly.

**It got 24, so the test failed.** The dictionary found 91 of 97 ingredients and added nothing wrong, but six words were missing. A small language model reached 26, still too few for a download of about 130 MB. That is why the page suggests ingredients while you type and always shows its list, instead of asking you to trust it. Details: [TRIAL.md](TRIAL.md).

## In Polish too

The switch is in the top right corner, and a browser set to Polish gets the Polish page at once. Translated in advance: the page, the names of 640 ingredients and the 45 saved wild cards. Rare foods such as fluted pumpkin keep their English names.

![The Polish page with a saved wild card: baked salmon with broccoli and rice](docs/polish.jpg)

The recipes are in Polish too: all 4,078 of them, about 813,000 words, translated in advance by the translator built into Chrome on one laptop. The page says it is a machine translation, and the English original is one click away.

**The translator changes amounts.** In the first test, "2 tsp salt" came back as two tablespoons. So short units are written out in full first, and a program compares the numbers and units of each line. A line where they do not match stays in English. Of 79,755 lines, 454 stay in English, and 3,675 recipes are fully in Polish. Details: [TRIAL.md](TRIAL.md#translating-recipes-into-polish).

**The translator gets kitchen words wrong.** "Refrigerate" became "freeze" and "shortening" became "shortening of time". So 57 rules put such words in plain English before translating ("keep in the refrigerator", "vegetable fat"), and 21 more fix repeated mistakes in the Polish. All 4,859 titles and subtitles were checked one by one with AI help, and 3,081 were rewritten: names like "Rhubarb Fool" or "Monkey Bread" do not survive word for word.

The rest of the translation is clear but clumsy, and a food can still get a wrong name.

## The wild card

Below the real recipes you can deal a wild card: one dish invented by AI, kept apart from the book and stamped "Nobody cooked this".

![A wild card on the right: Baked Salmon with Broccoli and Rice, with the stamp Nobody cooked this](docs/wild-card.jpg)

- **Everybody sees saved cards.** 45 dishes, dealt earlier by the AI built into Chrome and read one by one before they got a place here.
- **Desktop Chrome can invent a new one** for exactly your fridge, if it has its built-in model. It runs on your computer. The page asks before it downloads anything.
- **A program checks every dish** before you see it: each ingredient is used, nothing comes from outside your fridge, the amounts are like those in real recipes, and raw meat, fish and eggs are cooked. If the AI fails twice, the card is blank and the page says why.
- **Safe temperatures come from the FDA**, never from the AI.

This was tested before it was built, with the limit set in advance: 24 of 30 fridges had to get a dish that passes. **The first trial got 20, so it failed.** Most rejections were mistakes of the check. After it was corrected, a second trial with 30 new fridges got 25. Reading those 25 still showed two bad dishes, such as barley that would stay hard. Details: [TRIAL.md](TRIAL.md).

## What it can get wrong

- **A wild card can be a bad dish.** The check cannot taste, and nobody has cooked the cards.
- **It is not safe for allergies.** A program read the ingredients. In 609 of 35,130 ingredient lines it found nothing it knows, and it can be wrong in others. Lines it cannot read are counted as missing, unless the recipe calls them optional.
- Some recipes use things in the steps that are not on their own ingredient list.
- Volunteers wrote the recipes, and nobody has cooked them all to check.
- Salt, pepper, oil and water are always counted as yours.
- It checks what you have, not how much.

## Run it

You need Node 24 or newer (tested on 25.9).

```
npm install
npm run dev
npm test
```

The prepared recipes are in `public/data`. To build them again from the sources you also need Python (tested on 3.14) and about ten minutes, because the download is slow on purpose:

```
python scripts/fetch_recipes.py
python scripts/fetch_polish_names.py
npm run data
```

## Sources and licences

| What | Source | Licence |
|---|---|---|
| 3,632 recipes | [Wikibooks Cookbook](https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 446 recipes | [Public Domain Recipes](https://github.com/ronaldl29/public-domain-recipes) | Unlicense |
| Some Polish names | [Wikidata](https://www.wikidata.org/) | CC0 |
| Font | [EB Garamond](https://github.com/octaviopardo/EBGaramond12) | SIL Open Font License |
| Code | this repository | [MIT](LICENSE) |

The recipes from Wikibooks stay under CC BY-SA 4.0, also in `public/data`. They were laid out again, without pictures and footnotes, and every recipe links to its original page.

## Credits

**Author: Tomasz Grześkowiak** · [Portfolio](https://tomasz-grzeskowiak.github.io/) ([this project in my portfolio](https://tomasz-grzeskowiak.github.io/#/project/dinner-not-found)) · [LinkedIn](https://www.linkedin.com/in/tomasz-grzeskowiak)<br>Concept, design and code, with AI support in coding.
