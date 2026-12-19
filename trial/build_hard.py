"""A second, harder set, written after the dictionary scored 30/30 on the first one and before it was run on these.
Typos, missing accents, unusual ingredients, things that are NOT there. Same author as the dictionary, so still not independent."""
import json
from pathlib import Path

T = [
 ("en", "I have a leek, some crème fraîche and smoked salmon", "Leek;Crème Fraiche;Smoked Salmon|Salmon"),
 ("en", "one sad carrot, celery sticks, the end of a block of butter", "Carrot;Celery;Butter"),
 ("en", "we've got turkey mince, sweetcorn and tortillas", "Turkey;Corn;Tortilla"),
 ("en", "tomatos, mozarella, basil", "Tomato;Mozzarella Cheese;Basil"),
 ("en", "cooked rice, eggs, frozen peas, sesame oil. No soy sauce.", "Rice;Egg;Pea;Sesame Oil"),
 ("en", "broccoli and blue cheese", "Broccoli;Blue Cheese"),
 ("en", "I don't have any onions or garlic, but there is a butternut squash and sage", "Butternut Squash|Squash;Sage"),
 ("en", "pears, walnuts, honey, goat's cheese", "Pear;Walnut;Honey;Goat Cheese"),
 ("en", "ham hock, split peas, mustard", "Ham;Pea|Split Pea;Mustard"),
 ("en", "leftover roast lamb, couscous, mint and a pomegranate", "Lamb and Mutton;Couscous;Mint;Pomegranate"),
 ("en", "a can of tuna, mayo, gherkins, bread rolls", "Tuna;Mayonnaise;Pickle;Bread"),
 ("en", "What do I do with half a bottle of buttermilk and some blueberries", "Buttermilk;Blueberry"),
 ("pl", "mam w lodówce resztki pieczonego kurczaka, por i śmietanę 18%", "Chicken;Leek;Sour Cream|Cream"),
 ("pl", "kasza gryczana, kiszona kapusta i wędzony boczek", "Buckwheat;Sauerkraut;Bacon"),
 ("pl", "trzy jajka na twardo, majonez, rzodkiewka i szczypiorek", "Egg;Mayonnaise;Radish;Chive"),
 ("pl", "zalega mi pęto kiełbasy, dwie papryki i cukinia", "Sausage;Bell Pepper;Zucchini"),
 ("pl", "filety z dorsza, koper, masło; ziemniaków brak", "Cod;Dill;Butter"),
 ("pl", "wiśnie z kompotu, twaróg i bułka tarta", "Cherry;Cottage Cheese;Bread Crumbs"),
 ("pl", "kalafor, ser zolty, mleko", "Cauliflower;Cheese;Milk"),
 ("pl", "brokuły, makaron pełnoziarnisty i ser pleśniowy", "Broccoli;Pasta;Blue Cheese"),
 ("pl", "jest dynia, mleczko kokosowe i pasta curry", "Pumpkin;Coconut Milk|Coconut;Curry Powder|Curry Paste|Curry"),
 ("pl", "papryka wędzona, fasola z puszki, cebule dwie", "Paprika;Common Bean;Onion"),
 ("pl", "garść szpinaku, feta, ciasto filo", "Spinach;Feta Cheese;Phyllo Dough"),
 ("pl", "śledzie w occie, buraczki i jabłko", "Herring;Beet;Apple"),
]
out = [{"id": i + 1, "lang": l, "text": t, "expected": [e.split("|") for e in x.split(";")]} for i, (l, t, x) in enumerate(T)]
Path(__file__).with_name("hard.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
