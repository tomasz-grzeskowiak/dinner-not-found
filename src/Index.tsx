import { useState, type MouseEvent } from "react";
import type { Book } from "./data.ts";
import type { Match } from "./search.ts";
import { list } from "./words.ts";

const FIRST = 6;
const TRY = ["eggs, half a courgette, feta", "chicken, rice, onion", "jajka, mleko, mąka, masło"];

/** A normal link, so it can be opened in a new tab, but a plain click stays on the page. */
export const plainClick = (act: () => void) => (e: MouseEvent) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  act();
};

type Props = { book: Book; have: number[]; matches: Match[]; name: (i: number) => string; open: string; href: (id: string) => string; onOpen: (id: string) => void };

/** The index at the back of the book: your ingredients, the dishes under them, and what is missing instead of a page number. */
export function Index({ book, have, matches, name, open, href, onOpen }: Props) {
  const [all, setAll] = useState<number[]>([]);
  const groups = new Map<number, Match[]>();
  for (const m of matches) groups.set(m.under, [...(groups.get(m.under) ?? []), m]);
  const missing = (m: Match) => (m.missing.length ? m.missing.map((x) => (x.length ? book.labels[x[0]] : "something unusual")).join(", ") : "nothing missing");
  const see = (i: number) => [...groups.keys()].filter((g) => groups.get(g)!.some((m) => m.used.includes(i)));

  return (
    <div className="index">
      {[...groups].map(([i, dishes]) => {
        const shown = all.includes(i) ? dishes : dishes.slice(0, FIRST);
        return (
          <section key={i}>
            <h2><mark>{name(i)}</mark></h2>
            <ul>
              {shown.map((m) => {
                const rest = m.used.filter((u) => u !== i);
                return (
                  <li key={m.entry.id}>
                    <a href={href(m.entry.id)} aria-current={m.entry.id === open || undefined} onClick={plainClick(() => onOpen(m.entry.id))}>
                      <span className="dish">{m.entry.title}{rest.length > 0 && <i className="with">, with {rest.map(name).join(", ")}</i>}</span>
                      <span className={"need" + (m.missing.length ? "" : " none")}><span className="sr">{m.missing.length ? ", missing: " : ", "}</span>{missing(m)}</span>
                    </a>
                  </li>);
              })}
            </ul>
            {dishes.length > shown.length && <button className="more" onClick={() => setAll([...all, i])}>{dishes.length - shown.length} more with {name(i)}</button>}
          </section>);
      })}
      {groups.size > 0 && have.filter((i) => !groups.has(i)).map((i) => (
        <p key={i} className="see"><mark>{name(i)}</mark>, <i>{see(i).length ? "see" : book.search.isStaple(i) ? "always counted as yours" : "no dish here uses it"}</i> {see(i).map(name).join(", ")}</p>))}
    </div>
  );
}

const TOO_WIDE = / or |water|^(meat|fruit|vegetables|fish|dough|syrup|pulses)$/;

type IntroProps = { book: Book; onTry: (text: string) => void; last: string[]; onLast: () => void; onForget: () => void };
export const Intro = ({ book, onTry, last, onLast, onForget }: IntroProps) => <>
  <p className="intro">{book.entries.length.toLocaleString("en-GB")} real recipes, searched by what you already have. Write a list or a whole sentence, in English or Polish.</p>
  <p className="try">Try {TRY.map((t, n) => <span key={t}>{n > 0 && (n === TRY.length - 1 ? " or " : "; ")}<button onClick={() => onTry(t)}>{t}</button></span>)}</p>
  {last.length > 0 && <p className="try">Last time you had <button onClick={onLast}>{list(last)}</button>. Kept only in this browser. <button onClick={onForget}>Forget it</button></p>}
</>;

/** Before you type anything: the ingredients of the book from A to Z, as in a real index. */
export function Contents({ book, onPick }: { book: Book; onPick: (i: number) => void }) {
  const seen = new Set<string>(), letters = new Map<string, number[]>();
  const top = book.items.map((_, i) => i).filter((i) => {
    const label = book.labels[i];
    if (book.search.isStaple(i) || TOO_WIDE.test(label) || seen.has(label)) return false;
    return seen.add(label);
  }).slice(0, 130);
  for (const i of top.sort((a, b) => book.labels[a].localeCompare(book.labels[b], "en"))) {
    const l = book.labels[i][0].toUpperCase();
    letters.set(l, [...(letters.get(l) ?? []), i]);
  }
  return (
    <div className="contents">
      <h2>Index of ingredients</h2>
      <div className="letters">
        {[...letters].map(([l, ids]) => (
          <section key={l}><h3>{l}</h3><ul>{ids.map((i) => <li key={i}><button onClick={() => onPick(i)}>{book.labels[i]}</button></li>)}</ul></section>))}
      </div>
    </div>
  );
}
