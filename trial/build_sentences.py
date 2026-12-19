"""Test sentences and their correct answers. Written before the dictionary existed.
Each ingredient is a list of acceptable Wikibooks names; the first one is preferred."""
import json
from pathlib import Path

T = [
 ("en", "I have eggs, half a courgette and the rest of the feta.", ["Egg", "Zucchini", "Feta Cheese"]),
 ("en", "two chicken breasts, a red pepper, some rice and soy sauce", ["Chicken", "Bell Pepper", "Rice", "Soy Sauce"]),
 ("en", "There's a tin of chickpeas, an onion and a bunch of coriander going limp", ["Chickpea", "Onion", "Cilantro|Coriander"]),
 ("en", "leftover mashed potatoes, spring onions and a bit of cheddar", ["Potato", "Green Onion", "Cheddar Cheese"]),
 ("en", "bananas that are almost black, oats, peanut butter", ["Banana", "Oats", "Peanut Butter"]),
 ("en", "I've got minced beef, tinned tomatoes and kidney beans but no onions", ["Beef", "Tomato", "Common Bean|Kidney Bean"]),
 ("en", "aubergine, garlic, yoghurt, lemon", ["Eggplant", "Garlic", "Yogurt", "Lemon"]),
 ("en", "only milk, flour and one egg left", ["Milk", "Flour|Wheat Flour", "Egg"]),
 ("en", "coconut milk, sweet potato, spinach and a thumb of ginger", ["Coconut Milk|Coconut", "Sweet Potato", "Spinach", "Ginger"]),
 ("en", "half a cabbage, two carrots and bacon that expires tomorrow", ["Cabbage", "Carrot", "Bacon"]),
 ("en", "Salmon fillet, dill, sour cream, cucumber", ["Salmon", "Dill", "Sour Cream", "Cucumber"]),
 ("en", "some mushroms, parmesan and a splash of white wine", ["Mushroom", "Parmesan Cheese", "Wine"]),
 ("en", "What can I make with stale bread, tomatoes and basil?", ["Bread", "Tomato", "Basil"]),
 ("en", "puff pastry, apples, cinnamon and brown sugar", ["Puff Pastry", "Apple", "Cinnamon", "Brown Sugar"]),
 ("en", "prawns, chilli, lime and noodles, I'm out of fish sauce", ["Shrimp", "Chiles", "Lime", "Noodle"]),
 ("pl", "mam jajka, pół cukinii i resztę fety", ["Egg", "Zucchini", "Feta Cheese"]),
 ("pl", "udka z kurczaka, trzy ziemniaki i słoik ogórków kiszonych", ["Chicken", "Potato", "Pickle"]),
 ("pl", "puszka ciecierzycy, cebula i trochę natki pietruszki", ["Chickpea", "Onion", "Parsley"]),
 ("pl", "zostal mi twarog, smietana i rzodkiewki", ["Cottage Cheese|Quark|Farmer Cheese", "Sour Cream|Cream", "Radish"]),
 ("pl", "dwa banany, płatki owsiane i masło orzechowe", ["Banana", "Oats", "Peanut Butter"]),
 ("pl", "mielona wołowina, pomidory z puszki i czerwona fasola, ale nie mam cebuli", ["Beef", "Tomato", "Common Bean|Kidney Bean"]),
 ("pl", "buraki, czosnek i pół cytryny", ["Beet", "Garlic", "Lemon"]),
 ("pl", "zostało mi tylko mleko, mąka i jedno jajko", ["Milk", "Flour|Wheat Flour", "Egg"]),
 ("pl", "mleko kokosowe, batat, szpinak i kawałek imbiru", ["Coconut Milk|Coconut", "Sweet Potato", "Spinach", "Ginger"]),
 ("pl", "pół główki kapusty, kiełbasa i koncentrat pomidorowy", ["Cabbage", "Sausage", "Tomato Paste"]),
 ("pl", "łosoś, koperek, kwaśna śmietana, ogórek", ["Salmon", "Dill", "Sour Cream", "Cucumber"]),
 ("pl", "pieczarki, parmezan i resztka białego wina", ["Mushroom", "Parmesan Cheese", "Wine"]),
 ("pl", "co zrobić z czerstwego chleba, pomidorów i bazylii?", ["Bread", "Tomato", "Basil"]),
 ("pl", "czerwona soczewica, marchewka, seler i bulion warzywny", ["Lentil|Dal", "Carrot", "Celery|Celeriac", "Broth and Stock"]),
 ("pl", "krewetki, makaron, limonka i chili, skończył mi się sos rybny", ["Shrimp", "Pasta|Noodle", "Lime", "Chiles"]),
]
out = [{"id": i + 1, "lang": l, "text": t, "expected": [e.split("|") for e in x]} for i, (l, t, x) in enumerate(T)]
Path(__file__).with_name("sentences.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
