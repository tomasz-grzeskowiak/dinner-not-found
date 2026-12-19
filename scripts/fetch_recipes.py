"""Download recipe texts and ingredient pages. Output goes to data/raw."""
import json, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / "data" / "raw"
HEADERS = {"User-Agent": "recipe-script/0.1"}
WIKI = "https://en.wikibooks.org/w/api.php?"


def get(url):
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 502, 503) or attempt == 5:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 5 * (attempt + 1)))


def query(**params):
    """Yield every page of a generator query, following 'continue'."""
    params = dict(action="query", format="json", formatversion=2, maxlag=5, **params)
    pages, cont = {}, {}
    while True:
        data = json.loads(get(WIKI + urllib.parse.urlencode({**params, **cont})))
        for p in data.get("query", {}).get("pages", []):
            pages.setdefault(p["pageid"], {}).update(p)
        cont = data.get("continue")
        if not cont:
            return list(pages.values())
        time.sleep(0.3)


def category(name, **props):
    return query(generator="categorymembers", gcmtitle=f"Category:{name}", gcmnamespace=102, **props)


def wikibooks():
    recipes = category("Recipes", gcmlimit=50, prop="revisions", rvprop="content|ids|timestamp", rvslots="main")
    out = [{"title": p["title"], "revid": p["revisions"][0]["revid"], "text": p["revisions"][0]["slots"]["main"]["content"]}
           for p in recipes if p.get("revisions")]
    (RAW / "wikibooks_recipes.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print("wikibooks recipes", len(out))

    ingredients = category("Ingredients", gcmlimit=50, prop="redirects|pageprops|categories", rdlimit=500, cllimit=500)
    out = [{"title": p["title"], "redirects": [r["title"] for r in p.get("redirects", [])],
            "wikidata": p.get("pageprops", {}).get("wikibase_item"),
            "categories": [c["title"] for c in p.get("categories", [])]} for p in ingredients]
    (RAW / "wikibooks_ingredients.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print("wikibooks ingredients", len(out), "with wikidata", sum(bool(i["wikidata"]) for i in out),
          "redirects", sum(len(i["redirects"]) for i in out))


def public_domain():
    tree = json.loads(get("https://api.github.com/repos/ronaldl29/public-domain-recipes/git/trees/main?recursive=1"))
    paths = [x["path"] for x in tree["tree"] if x["path"].startswith("content/") and x["path"].endswith(".md")]
    base = "https://raw.githubusercontent.com/ronaldl29/public-domain-recipes/" + tree["sha"] + "/"
    with ThreadPoolExecutor(8) as pool:
        texts = pool.map(lambda p: get(base + urllib.parse.quote(p)).decode("utf-8"), paths)
        out = [{"path": p, "commit": tree["sha"], "text": t} for p, t in zip(paths, texts)]
    (RAW / "public_domain_recipes.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print("public domain recipes", len(out))


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    wikibooks()
    public_domain()


if __name__ == "__main__":
    main()
