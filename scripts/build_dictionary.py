"""Build data/ingredients.json: one entry per ingredient with its English and Polish names."""
import collections, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
load = lambda n: json.loads((RAW / n).read_text(encoding="utf-8"))
short = lambda s: s.removeprefix("Cookbook:").strip()


NOT_NAMES = {"black", "white", "red", "green", "dough", "brown", "dog", "pig", "cow"}  # link texts that are not an ingredient alone


def table(name):
    out = {}
    for line in (ROOT / "data" / name).read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            key, names = line.split(":", 1)
            out.setdefault(key.strip(), []).extend(n.strip() for n in names.split("|"))
    return out


def main():
    pages, recipes, wikidata = load("wikibooks_ingredients.json"), load("wikibooks_recipes.json"), load("wikidata_polish.json")
    own_en, own_pl = table("names_en.txt"), table("names_pl.txt")
    target = {short(r).lower(): short(p["title"]) for p in pages for r in p["redirects"]}
    target.update({short(p["title"]).lower(): short(p["title"]) for p in pages})

    used, shown = collections.Counter(), collections.defaultdict(collections.Counter)
    for r in recipes:
        seen = set()
        for link, text in re.findall(r"\[\[Cookbook:([^|\]#]+)(?:\|([^\]]+))?\]\]", r["text"]):
            name = target.get(link.strip().replace("_", " ").lower())
            if name:
                seen.add(name)
                shown[(text or link).strip().lower()][name] += 1
        used.update(seen)

    names = {short(p["title"]): {"en": set(), "pl": set()} for p in pages}
    for key in own_en.keys() | own_pl.keys():
        names.setdefault(key, {"en": {key.lower()}, "pl": set()})
    owner = {}
    claim = lambda alias, name: owner.setdefault(alias.lower().replace("_", " ").strip(), name)
    for name, aliases in own_en.items():
        for a in aliases: claim(a, name)
    for name in names: claim(name, name)
    for alias, name in target.items(): claim(alias, name)
    for name in names:
        if name.endswith(" Cheese"): claim(name.removesuffix(" Cheese"), name)
    for text, owners in shown.items():
        name, n = owners.most_common(1)[0]
        if n >= 2 and re.fullmatch(r"[a-zà-ÿ' -]{3,40}", text): claim(text, name)
    for alias, name in owner.items():
        if len(alias) >= 2 and alias not in NOT_NAMES: names[name]["en"].add(alias)

    taken = {a for v in own_pl.values() for a in v}
    for name, entry in names.items():
        own = own_pl.get(name)
        entry["pl"].update(own or [a.lower() for a in wikidata.get(name, {}).get("pl", [])[:1] if a.lower() not in taken])

    out = [{"name": n, "used": used[n], "en": sorted(v["en"]), "pl": sorted(v["pl"])} for n, v in names.items()]
    out.sort(key=lambda x: (-x["used"], x["name"]))
    (ROOT / "data" / "ingredients.json").write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    unknown = sorted((own_en.keys() | own_pl.keys()) - {short(p["title"]) for p in pages})
    print(len(out), "ingredients;", sum(bool(x["pl"]) for x in out), "with Polish;", sum(len(x["en"]) for x in out), "English and", sum(len(x["pl"]) for x in out), "Polish names")
    top = [x for x in out if x["used"]][:300]
    print("top 300 without Polish:", ", ".join(x["name"] for x in top if not x["pl"]))
    print("added by hand, no Wikibooks page:", ", ".join(unknown))


if __name__ == "__main__":
    main()
