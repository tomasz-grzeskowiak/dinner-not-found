import { useEffect, useRef, useState } from "react";
import { loadRecipe, type Book, type Recipe } from "./data.ts";
import { lang, t } from "./i18n.ts";
import { plainClick } from "./Index.tsx";
import { dish, type Entry } from "./search.ts";
import { TranslateBar } from "./TranslateBar.tsx";
import { useTranslation } from "./translate.ts";
import { list } from "./words.ts";

type Props = { chosen: boolean; book: Book; entry: Entry; have: number[]; name: (i: number) => string; href: (id: string) => string; onBack: () => void; onOpen: (id: string) => void };
type Line = Recipe["lines"][number];

/** "Prep: 10 minutes Cooking: 20 minutes" already says what it is. */
const timeLine = (s: string) => (/:/.test(s) ? s.replace(/(\S) (?=[A-Z][a-z]+(?: [a-z]+)?:)/g, "$1 · ") : s);

export function RecipePage({ chosen, book, entry, have, name, href, onBack, onOpen }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null), [failed, setFailed] = useState(false), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let here = true;
    loadRecipe(book, entry).then((r) => here && setRecipe(r), () => here && setFailed(true));
    return () => { here = false; };
  }, [book, entry]);
  useEffect(() => {
    if (!chosen) return; // opened by the page itself: leave the reader where they are
    if (matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
    document.title = `${entry.title} · 404: Dinner not found`;
    return () => { document.title = "404: Dinner not found"; };
  }, [chosen, entry]);

  const missing = book.search.missingFor(entry, have), words = missing.map((m) => (m.length ? book.labels[m[0]] : t.unusual));
  const verdict = !have.length ? "" : !missing.length ? t.all : missing.length <= 4 ? t.only(list(words)) : t.need(missing.length);
  const versions = book.entries.filter((e) => e !== entry && dish(e.title) === dish(entry.title));
  const time = recipe?.time ? timeLine(recipe.time) : "";
  const tr = useTranslation(recipe ? [entry.title, entry.sub, recipe.intro, recipe.serves, time, ...recipe.lines.flatMap((l) => [l.group ?? "", l.text]), ...recipe.steps.flatMap((s) => [s.title, ...s.list]), ...recipe.notes] : []), { say } = tr;
  const written = tr.on ? undefined : "en"; // the language of the recipe, for screen readers and for the browser's own translator
  const groups: { title: string; lines: Line[] }[] = [];
  for (const l of recipe?.lines ?? []) {
    if (groups.at(-1)?.title !== (l.group ?? "")) groups.push({ title: l.group ?? "", lines: [] });
    groups.at(-1)!.lines.push(l);
  }

  return (
    <article>
      <button className="back" onClick={onBack}>{t.back}</button>
      <h2 ref={title} tabIndex={-1} lang={written}>{say(entry.title)}</h2>
      {entry.sub && <p className="sub" lang={written}>{say(entry.sub)}</p>}
      {tr.on && <p className="sub">Oryginalny tytuł: <span lang="en">{entry.title}</span></p>}
      {verdict && <p className="verdict">{verdict}</p>}
      {failed && <p className="note">{t.recipeNotLoaded}</p>}
      {!failed && !recipe && <p className="note" role="status">{t.turning}</p>}
      {recipe && <>
        {lang !== "en" && <TranslateBar tr={tr} />}
        {recipe.intro && <p className="note" lang={written}>{say(recipe.intro)}</p>}
        {(recipe.serves || recipe.time) && <p className="facts" lang={written}>{[recipe.serves && `${t.serves}: ${say(recipe.serves)}`, time && (/:/.test(time) ? say(time) : `${t.time}: ${say(time)}`)].filter(Boolean).join(" · ")}</p>}
        <div className="columns" lang={written}>
          <div className="what">
            <h3 className="sr">{t.ingredients}</h3>
            {groups.map((g, n) => <div key={n}>{g.title && <h4>{say(g.title)}</h4>}<ul>{g.lines.map((l, k) => <IngredientLine key={k} line={l} />)}</ul></div>)}
          </div>
          <div className="how">
            <h3 className="sr">{t.steps}</h3>
            {recipe.steps.map((s, n) => <div key={n}>{s.title && <h4>{say(s.title)}</h4>}<ol>{s.list.map((x, k) => <li key={k}>{say(x)}</li>)}</ol></div>)}
            {recipe.notes.length > 0 && <div className="notes"><h4>{t.notes}</h4><ul>{recipe.notes.map((x, k) => <li key={k}>{say(x)}</li>)}</ul></div>}
          </div>
        </div>
        {versions.length > 0 && <p className="others">{t.versions}: {versions.map((v, n) => (
          <span key={v.id}>{n > 0 && ", "}<a href={href(v.id)} onClick={plainClick(() => onOpen(v.id))}>{v.title}{v.title === entry.title && v.sub && ` (${v.sub})`}</a></span>))}</p>}
        <p className="source">
          {recipe.source === "wikibooks"
            ? lang === "pl"
              ? <>Z <a href={recipe.url}>Wikibooks Cookbook</a>, autorami są jej współtwórcy, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Tutaj w innym układzie, bez zdjęć i przypisów{tr.on && ", w tłumaczeniu maszynowym"}.</>
              : <>From <a href={recipe.url}>the Wikibooks Cookbook</a>, written by its contributors, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Laid out again here, without pictures and footnotes.</>
            : <>{lang === "pl" ? "Z" : "From"} <a href={recipe.url}>Public Domain Recipes</a>{recipe.by && <>, {lang === "pl" ? "autor:" : "by"} {recipe.by}</>}.</>}
        </p>
      </>}
    </article>
  );

  function IngredientLine({ line }: { line: Line }) {
    const mine = line.any.map((i) => ({ wanted: i, own: book.search.covers(i, have) })).filter((x) => x.own !== undefined);
    const swap = mine.length && mine.every((x) => x.own !== x.wanted) ? mine[0].own : undefined;
    return <li>{mine.length ? <mark>{say(line.text)}</mark> : say(line.text)}{swap !== undefined && <small lang={lang}>{t.swap(name(swap))}</small>}</li>;
  }
}
