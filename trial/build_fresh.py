"""Third set, written after the fixes and run once. This score decides: 27 of 30."""
import json
from pathlib import Path

T = [
 ("en", "eggs milk flour butter", "Egg;Milk;Flour|Wheat Flour;Butter"),
 ("en", "So I bought too many peaches and there's also ricotta and some honey", "Peach;Ricotta;Honey"),
 ("en", "Half a pack of bacon, 3 eggs, parmesan, spaghetti", "Bacon;Egg;Parmesan Cheese;Spaghetti|Pasta"),
 ("en", "cauliflower + curry powder + natural yogurt", "Cauliflower;Curry Powder;Yogurt"),
 ("en", "we have pumpkin, lentils, cumin and no cream", "Pumpkin;Lentil;Cumin"),
 ("en", "A whole chicken, lemons, fresh thyme and baby potatoes", "Chicken;Lemon;Thyme;Potato"),
 ("en", "asparagus, hollandaise, poached eggs", "Asparagus;Egg;Hollandaise Sauce|Hollandaise"),
 ("en", "tofu, pak choi, ginger and some leftover rice noodles", "Tofu;Bok Choy;Ginger;Noodle|Rice Noodle"),
 ("en", "Is there anything I can do with beetroot and goat cheese?", "Beet;Goat Cheese"),
 ("en", "red cabbage, apple, a little red wine vinegar", "Cabbage|Red Cabbage;Apple;Vinegar"),
 ("en", "brussel sprouts, chestnuts, pancetta", "Brussels Sprout;Chestnut;Pancetta"),
 ("en", "ground pork, cabbage, soy sauce, dumpling wrappers", "Pork;Cabbage;Soy Sauce;Dumpling Wrapper|Wonton Wrapper"),
 ("en", "my kids only eat pasta, peas and cheese", "Pasta;Pea;Cheese"),
 ("en", "stale croissants, dark chocolate, cream", "Croissant;Chocolate;Cream"),
 ("en", "ran out of eggs but I do have bananas, yoghurt and oats", "Banana;Yogurt;Oats"),
 ("pl", "jajka mleko mąka masło", "Egg;Milk;Flour|Wheat Flour;Butter"),
 ("pl", "Kupiłam za dużo śliwek, jest też cynamon i kruszonka", "Plum;Cinnamon"),
 ("pl", "makaron, śmietanka 30%, łosoś wędzony, szpinak", "Pasta;Cream;Smoked Salmon|Salmon;Spinach"),
 ("pl", "kalafior, bułka tarta i masełko", "Cauliflower;Bread Crumbs;Butter"),
 ("pl", "mam dynię, soczewicę i kumin, ale brak śmietany", "Pumpkin;Lentil;Cumin"),
 ("pl", "cały kurczak, cytryny, tymianek, młode ziemniaki", "Chicken;Lemon;Thyme;Potato"),
 ("pl", "szparagi i jajka, bez boczku", "Asparagus;Egg"),
 ("pl", "wołowina na gulasz, cebule, papryka w proszku, kminek", "Beef;Onion;Paprika;Caraway"),
 ("pl", "czy z buraków i koziego sera da się coś zrobić", "Beet;Goat Cheese"),
 ("pl", "kapusta kiszona, grzyby suszone, groch", "Sauerkraut;Mushroom;Pea"),
 ("pl", "dwa jabłka, gruszka, garść orzechów włoskich, miód", "Apple;Pear;Walnut;Honey"),
 ("pl", "mięso mielone wieprzowe, ryż, kapusta, przecier", "Pork|Meat;Rice;Cabbage;Tomato Paste|Tomato"),
 ("pl", "dzieci jedzą tylko makaron z serem i groszek", "Pasta;Cheese;Pea"),
 ("pl", "ugotowałam za dużo kaszy jaglanej, mam też rodzynki i mleko", "Millet;Raisin;Milk"),
 ("pl", "skończyły mi się jajka, ale mam banany, jogurt i płatki owsiane", "Banana;Yogurt;Oats"),
]
out = [{"id": i + 1, "lang": l, "text": t, "expected": [e.split("|") for e in x.split(";")]} for i, (l, t, x) in enumerate(T)]
Path(__file__).with_name("fresh.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
