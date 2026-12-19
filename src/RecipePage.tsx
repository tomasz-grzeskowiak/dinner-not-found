import { useEffect, useRef, useState } from "react";
import { loadRecipe, type Book, type Recipe } from "./data.ts";
import { plainClick } from "./Index.tsx";
import { dish, type Entry } from "./search.ts";
import { list } from "./words.ts";

type Props = { chosen: boolean; book: Book; entry: Entry; have: number[]; name: (i: number) => string; href: (id: string) => string; onBack: () => void; onOpen: (id: string) => void };
type Line = Recipe["lines"][number];

/** "Prep: 10 minutes Cooking: 20 minutes" already says what it is. */
const timeLine = (t: string) => (/:/.test(t) ? t.replace(/(\S) (?=[A-Z][a-z]+(?: [a-z]+)?:)/g, "$1 · ") : `Time: ${t}`);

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

  const missing = book.search.missingFor(entry, have), words = missing.map((m) => (m.length ? book.labels[m[0]] : "something unusual"));
  const verdict = !have.length ? "" : !missing.length ? "You have everything." : missing.length <= 4 ? `You only need ${list(words)}.` : `You need ${missing.length} more things.`;
  const versions = book.entries.filter((e) => e !== entry && dish(e.title) === dish(entry.title));
  const groups: { title: string; lines: Line[] }[] = [];
  for (const l of recipe?.lines ?? []) {
    if (groups.at(-1)?.title !== (l.group ?? "")) groups.push({ title: l.group ?? "", lines: [] });
    groups.at(-1)!.lines.push(l);
  }

  return (
    <article>
      <button className="back" onClick={onBack}>← Back to the index</button>
      <h2 ref={title} tabIndex={-1}>{entry.title}</h2>
      {entry.sub && <p className="sub">{entry.sub}</p>}
      {verdict && <p className="verdict">{verdict}</p>}
      {failed && <p className="note">This recipe did not load. Check your connection and open it again.</p>}
      {!failed && !recipe && <p className="note" role="status">Turning the page…</p>}
      {recipe && <>
        {recipe.intro && <p className="note">{recipe.intro}</p>}
        {(recipe.serves || recipe.time) && <p className="facts">{[recipe.serves && `Serves: ${recipe.serves}`, recipe.time && timeLine(recipe.time)].filter(Boolean).join(" · ")}</p>}
        <div className="columns">
          <div className="what">
            <h3 className="sr">Ingredients</h3>
            {groups.map((g, n) => <div key={n}>{g.title && <h4>{g.title}</h4>}<ul>{g.lines.map((l, k) => <IngredientLine key={k} line={l} />)}</ul></div>)}
          </div>
          <div className="how">
            <h3 className="sr">Steps</h3>
            {recipe.steps.map((s, n) => <div key={n}>{s.title && <h4>{s.title}</h4>}<ol>{s.list.map((t, k) => <li key={k}>{t}</li>)}</ol></div>)}
            {recipe.notes.length > 0 && <div className="notes"><h4>Notes</h4><ul>{recipe.notes.map((t, k) => <li key={k}>{t}</li>)}</ul></div>}
          </div>
        </div>
        {versions.length > 0 && <p className="others">Other versions: {versions.map((v, n) => (
          <span key={v.id}>{n > 0 && ", "}<a href={href(v.id)} onClick={plainClick(() => onOpen(v.id))}>{v.title}{v.title === entry.title && v.sub && ` (${v.sub})`}</a></span>))}</p>}
        <p className="source">
          {recipe.source === "wikibooks"
            ? <>From <a href={recipe.url}>the Wikibooks Cookbook</a>, written by its contributors, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Laid out again here, without pictures and footnotes.</>
            : <>From <a href={recipe.url}>Public Domain Recipes</a>{recipe.by && <>, by {recipe.by}</>}.</>}
        </p>
      </>}
    </article>
  );

  function IngredientLine({ line }: { line: Line }) {
    const mine = line.any.map((i) => ({ wanted: i, own: book.search.covers(i, have) })).filter((x) => x.own !== undefined);
    const swap = mine.length && mine.every((x) => x.own !== x.wanted) ? mine[0].own : undefined;
    return <li>{mine.length ? <mark>{line.text}</mark> : line.text}{swap !== undefined && <small>try your {name(swap)}</small>}</li>;
  }
}
