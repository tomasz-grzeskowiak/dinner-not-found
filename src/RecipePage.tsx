import { useEffect, useRef, useState } from "react";
import { called, loadPolish, loadRecipe, type Book, type Recipe } from "./data.ts";
import { lang, t } from "./i18n.ts";
import { plainClick } from "./Index.tsx";
import { dish, type Entry } from "./search.ts";
import { textsOf, timeLine } from "./texts.ts";
import { list } from "./words.ts";

type Props = { chosen: boolean; book: Book; entry: Entry; have: number[]; name: (i: number) => string; href: (id: string) => string; onBack: () => void; onOpen: (id: string) => void };
type Line = Recipe["lines"][number];

export function RecipePage({ chosen, book, entry, have, name, href, onBack, onOpen }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null), [polish, setPolish] = useState<Map<string, string> | null>(null), [original, setOriginal] = useState(false), [failed, setFailed] = useState(false), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let here = true;
    loadRecipe(book, entry).then(async (r) => {
      const p = lang === "pl" ? await loadPolish(book, entry, r).catch(() => null) : null;
      if (here) { setPolish(p); setRecipe(r); }
    }).catch(() => here && setFailed(true));
    return () => { here = false; };
  }, [book, entry]);
  useEffect(() => {
    if (!chosen) return; // opened by the page itself: leave the reader where they are
    if (matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
    document.title = `${called(entry).title} · 404: Dinner not found`;
    return () => { document.title = "404: Dinner not found"; };
  }, [chosen, entry]);

  const missing = book.search.missingFor(entry, have), words = missing.map((m) => (m.length ? book.labels[m[0]] : t.unusual));
  const verdict = !have.length ? "" : !missing.length ? t.all : missing.length <= 4 ? t.only(list(words)) : t.need(missing.length);
  const versions = book.entries.filter((e) => e !== entry && dish(e.title) === dish(entry.title));
  const time = recipe?.time ? timeLine(recipe.time) : "";
  const translated = polish !== null && !original, shownAs = original ? entry : called(entry);
  const say = (s: string) => (translated && polish.get(s)) || s;
  const en = (s: string) => (lang === "en" || (translated && (polish.has(s) || !/[a-z]{2}/i.test(s))) ? undefined : "en"); // for screen readers: which lines are in English
  const kept = translated && recipe ? textsOf(recipe).slice(2).some((s) => en(s)) : false;
  const groups: { title: string; lines: Line[] }[] = [];
  for (const l of recipe?.lines ?? []) {
    if (groups.at(-1)?.title !== (l.group ?? "")) groups.push({ title: l.group ?? "", lines: [] });
    groups.at(-1)!.lines.push(l);
  }

  return (
    <article>
      <button className="back" onClick={onBack}>{t.back}</button>
      <h2 ref={title} tabIndex={-1} lang={shownAs === entry && lang !== "en" ? "en" : undefined}>{shownAs.title}</h2>
      {shownAs.sub && <p className="sub">{shownAs.sub}</p>}
      {shownAs !== entry && shownAs.title !== entry.title && <p className="sub">Oryginalny tytuł: <span lang="en">{entry.title}</span></p>}
      {verdict && <p className="verdict">{verdict}</p>}
      {failed && <p className="note">{t.recipeNotLoaded}</p>}
      {!failed && !recipe && <p className="note" role="status">{t.turning}</p>}
      {recipe && <>
        {lang !== "en" && <div className="translate">
          {polish && <p className="buttons"><button onClick={() => setOriginal(!original)}>{original ? "Pokaż po polsku" : "Pokaż oryginał"}</button></p>}
          <p className="small">{!polish ? "Nie udało się wczytać tłumaczenia, więc przepis jest po angielsku." : original ? "Oryginał po angielsku." : `Tłumaczenie maszynowe, może zawierać błędy.${kept ? " Linie, w których tłumacz zmienił liczbę lub miarę, zostają po angielsku." : ""}`}</p>
        </div>}
        {recipe.intro && <p className="note" lang={en(recipe.intro)}>{say(recipe.intro)}</p>}
        {(recipe.serves || recipe.time) && <p className="facts">{[recipe.serves && `${t.serves}: ${say(recipe.serves)}`, time && (/:/.test(time) ? say(time) : `${t.time}: ${say(time)}`)].filter(Boolean).join(" · ")}</p>}
        <div className="columns">
          <div className="what">
            <h3 className="sr">{t.ingredients}</h3>
            {groups.map((g, n) => <div key={n}>{g.title && <h4 lang={en(g.title)}>{say(g.title)}</h4>}<ul>{g.lines.map((l, k) => <IngredientLine key={k} line={l} />)}</ul></div>)}
          </div>
          <div className="how">
            <h3 className="sr">{t.steps}</h3>
            {recipe.steps.map((s, n) => <div key={n}>{s.title && <h4 lang={en(s.title)}>{say(s.title)}</h4>}<ol>{s.list.map((x, k) => <li key={k} lang={en(x)}>{say(x)}</li>)}</ol></div>)}
            {recipe.notes.length > 0 && <div className="notes"><h4>{t.notes}</h4><ul>{recipe.notes.map((x, k) => <li key={k} lang={en(x)}>{say(x)}</li>)}</ul></div>}
          </div>
        </div>
        {versions.length > 0 && <p className="others">{t.versions}: {versions.map((v, n) => (
          <span key={v.id}>{n > 0 && ", "}<a href={href(v.id)} onClick={plainClick(() => onOpen(v.id))}>{called(v).title}{called(v).title === called(entry).title && v.sub && ` (${called(v).sub})`}</a></span>))}</p>}
        <p className="source">
          {recipe.source === "wikibooks"
            ? lang === "pl"
              ? <>Z <a href={recipe.url}>Wikibooks Cookbook</a>, autorami są jej współtwórcy, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Tutaj w innym układzie, bez zdjęć i przypisów{translated && ", w tłumaczeniu maszynowym"}.</>
              : <>From <a href={recipe.url}>the Wikibooks Cookbook</a>, written by its contributors, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Laid out again here, without pictures and footnotes.</>
            : <>{lang === "pl" ? "Z" : "From"} <a href={recipe.url}>Public Domain Recipes</a>{recipe.by && <>, {lang === "pl" ? "autor:" : "by"} {recipe.by}</>}.</>}
        </p>
      </>}
    </article>
  );

  function IngredientLine({ line }: { line: Line }) {
    const mine = line.any.map((i) => ({ wanted: i, own: book.search.covers(i, have) })).filter((x) => x.own !== undefined);
    const swap = mine.length && mine.every((x) => x.own !== x.wanted) ? mine[0].own : undefined;
    return <li lang={en(line.text)}>{mine.length ? <mark>{say(line.text)}</mark> : say(line.text)}{swap !== undefined && <small lang={lang}>{t.swap(name(swap))}</small>}</li>;
  }
}
