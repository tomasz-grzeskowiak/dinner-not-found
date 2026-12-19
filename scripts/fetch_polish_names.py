"""Polish names of ingredients from Wikidata, in batches of 50."""
import json, time, urllib.parse
from pathlib import Path
from fetch_recipes import RAW, get

ing = json.loads((RAW / "wikibooks_ingredients.json").read_text(encoding="utf-8"))
ids = {i["wikidata"]: i["title"].removeprefix("Cookbook:") for i in ing if i["wikidata"]}
out, keys = {}, list(ids)
for n in range(0, len(keys), 50):
    q = urllib.parse.urlencode(dict(action="wbgetentities", ids="|".join(keys[n:n + 50]), props="labels|aliases", languages="pl|en", format="json"))
    for k, e in json.loads(get("https://www.wikidata.org/w/api.php?" + q)).get("entities", {}).items():
        pl = [e["labels"]["pl"]["value"]] if "pl" in e.get("labels", {}) else []
        out[ids.get(k, k)] = {"pl": pl + [a["value"] for a in e.get("aliases", {}).get("pl", [])], "en": e.get("labels", {}).get("en", {}).get("value")}
    time.sleep(0.5)
(RAW / "wikidata_polish.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "entities,", sum(bool(v["pl"]) for v in out.values()), "with a Polish name")
