import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { inLang, loadBook, loadTitles, type Book } from "./data.ts";
import { ErrorPage, type Problem } from "./ErrorPage.tsx";
import { FridgeInput } from "./FridgeInput.tsx";
import { Contents, Index, Intro, plainClick } from "./Index.tsx";
import { keepLang, lang, t, type Lang } from "./i18n.ts";
import { recall, remember } from "./memory.ts";
import { RecipePage } from "./RecipePage.tsx";
import { WildCard } from "./WildCard.tsx";
import type { Kind } from "./search.ts";
import { indexForm, list, sameWord, slug } from "./words.ts";

type Shelf = Kind | "all";
const SHELVES = ["dinner", "sweet", "all"] as const;

const WILD = "wild-card"; // opens in the place of a recipe

// The address holds the fridge and the open recipe, so "back" works and a link can be shared.
type Place = { have: number[]; shelf: Shelf; recipe: string };
function readPlace(book: Book): Place {
  const q = new URLSearchParams(location.hash.slice(1)), ids = new Map(book.items.map((x, i) => [slug(x.name), i]));
  const shelf = q.get("in") as Shelf, recipe = q.get("recipe") ?? "";
  const have = (q.get("have") ?? "").split(",").map((s) => ids.get(s)).filter((x): x is number => x !== undefined);
  return { have: [...new Set(have)], shelf: SHELVES.some((s) => s === shelf) ? shelf : "dinner", recipe: recipe === WILD || book.byId.has(recipe) ? recipe : "" };
}
function hashOf(book: Book, p: Place) {
  const parts = [p.have.length && "have=" + p.have.map((i) => slug(book.items[i].name)).join(","), p.shelf !== "dinner" && "in=" + p.shelf, p.recipe && "recipe=" + p.recipe, lang !== "en" && "lang=" + lang];
  return "#" + parts.filter(Boolean).join("&");
}

// On a wide screen both pages of the book are visible, so the best dish is opened right away.
const wide = matchMedia("(min-width: 900px)");
const useWide = () => useSyncExternalStore((f) => { wide.addEventListener("change", f); return () => wide.removeEventListener("change", f); }, () => wide.matches);

export function App() {
  const [book, setBook] = useState<Book | null>(null), [failed, setFailed] = useState(false), [on, setOn] = useState(lang);
  const load = useCallback(() => { setFailed(false); loadBook().then(async (b) => { if (lang === "pl") await loadTitles(b).catch(() => {}); setBook(b); }, () => setFailed(true)); }, []);
  useEffect(load, [load]);
  if (failed) return <ErrorPage problem={{ code: "ERR_BOOK_NOT_DELIVERED", text: t.notLoaded, tips: [] }} button={t.tryAgain} onReload={load} />;
  if (!book) return <p className="loading" role="status">{t.opening}</p>;
  return <Kitchen book={inLang(book, on)} onLang={async (l) => { if (l === "pl") await loadTitles(book).catch(() => {}); keepLang(l); setOn(l); }} />;
}

function Kitchen({ book, onLang }: { book: Book; onLang: (l: Lang) => Promise<void> }) {
  const [place, setPlace] = useState(() => readPlace(book));
  const [said, setSaid] = useState<Record<number, string>>({}); // the word you used: "courgette" or "cukinia"
  const [unknown, setUnknown] = useState<string[]>([]);
  const [asked, setAsked] = useState<"" | "empty" | "unknown">("");
  const [calm, setCalm] = useState(""); // the fridge for which the error page was already closed
  const input = useRef<HTMLInputElement>(null), focusInput = useRef(false);
  const { have, shelf, recipe } = place;

  useEffect(() => {
    const back = () => setPlace(readPlace(book));
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [book]);
  const go = (next: Partial<Place>) => {
    const n = { ...place, ...next }, url = hashOf(book, n);
    if (url !== (location.hash || "#")) history.pushState(null, "", url);
    setPlace(n);
  };

  const matches = useMemo(() => book.search.find(have, shelf), [book, have, shelf]);
  const key = have.join() + shelf, entry = recipe ? book.byId.get(recipe) : undefined, wild = recipe === WILD;
  const bothPages = useWide(), shown = entry ?? (bothPages ? matches[0]?.entry : undefined);
  // On a phone the recipe replaces the index, so coming back must land on the same line.
  const line = useRef(0), openId = recipe || undefined;
  useLayoutEffect(() => {
    history.scrollRestoration = "manual";
    if (!openId || bothPages) return;
    return () => window.scrollTo(0, line.current);
  }, [openId, bothPages]);
  const open = (id: string) => { if (!recipe) line.current = window.scrollY; go({ recipe: id }); };
  const name = (i: number) => said[i] ?? book.labels[i];

  const [last, setLast] = useState(() => recall(book)); // the fridge from the previous visit
  const keep = (have: number[], words = said) => { const f = { have, said: words }; remember(book, f); setLast(f); };

  // Trying an example does not overwrite your own fridge.
  const add = (text: string, example = false) => {
    const r = book.parser.parse(text, lang), ids = r.found.map((f) => book.search.idOf(f.name)!);
    const words = { ...said, ...Object.fromEntries(r.found.flatMap((f, n) => (f.how === "exact" ? [[ids[n], indexForm(f.text, book.items[ids[n]])]] : []))) };
    setSaid(words);
    setUnknown(r.unknown);
    const all = [...new Set([...have, ...ids])];
    if (!all.length) return setAsked(r.unknown.length ? "unknown" : "empty");
    if (!example) keep(all, words);
    go({ have: all, recipe: "" });
  };

  const stuck = have.length > 0 && !matches.length && !recipe && calm !== key;
  const help = useMemo(() => (stuck ? book.search.unlock(have, shelf) : []), [book, stuck, have, shelf]);
  const problem = ((): Problem | null => {
    if (asked === "empty") return { code: "ERR_EMPTY_FRIDGE", text: t.emptyFridge, tips: [{ text: t.writeOne }, { text: t.milk }] };
    if (asked === "unknown") return { code: "ERR_UNKNOWN_FOOD", text: t.neverHeard(list(unknown.map(t.quote))), tips: [{ text: t.otherName }, { text: t.spelling }] };
    if (!stuck) return null;
    const others = shelf === "all" ? 0 : book.search.find(have, "all").length;
    return {
      code: help[0] ? "ERR_NO_" + slug(book.names.en[help[0].ids[0]]).replace(/-/g, "_").toUpperCase() : "ERR_NOTHING_MATCHES",
      text: t.tooLong(list(have.map(name)), shelf),
      tips: [
        { text: t.milk },
        ...(have.every((i) => book.search.isStaple(i)) ? [{ text: t.addFood, note: t.staples }] : []),
        ...help.map((h) => ({ text: t.adding(list(h.ids.map((i) => book.labels[i]))), note: t.finds(h.recipes, shelf), act: () => { const all = [...have, ...h.ids]; keep(all); go({ have: all }); } })),
        ...(others ? [{ text: t.everything, note: t.notOnly(others), act: () => go({ shelf: "all" }) }] : []),
        ...(have.some((i) => !book.search.isStaple(i)) ? [{ text: t.dealing, note: t.oneDish, act: () => go({ recipe: WILD }) }] : []),
      ],
    };
  })();

  useEffect(() => { if (focusInput.current && !problem) { input.current?.focus(); focusInput.current = false; } });
  if (problem) return <ErrorPage problem={problem} button={t.reload} onReload={() => { focusInput.current = true; setAsked(""); setCalm(key); }} />;

  const other: Lang = lang === "en" ? "pl" : "en";
  const ready = matches.filter((m) => !m.missing.length).length;
  return (
    <div className={"book" + (recipe ? " open" : "")}>
      <header>
        <p className="logo"><a href="#" onClick={(e) => { e.preventDefault(); setUnknown([]); go({ have: [], shelf: "dinner", recipe: "" }); }}>404: Dinner not found</a></p>
        <button className="language" lang={other} onClick={async () => { await onLang(other); history.replaceState(null, "", hashOf(book, readPlace(book))); }}>{t.other}</button>
      </header>
      <main>
        <section className="left" aria-label={t.left}>
          <h1><label htmlFor="fridge">{t.fridge}</label></h1>
          <FridgeInput book={book} taken={have} inputRef={input} onSubmit={add} />
          {have.length > 0 && (
            <ul className="have" aria-label={t.have}>
              {have.map((i) => (
                <li key={i}>
                  <mark>{name(i)}</mark>{said[i] && !sameWord(said[i], book.labels[i]) && <small> {book.labels[i]}</small>}
                  <button aria-label={t.remove(name(i))} onClick={() => { const rest = have.filter((x) => x !== i); keep(rest); go({ have: rest, recipe: "" }); }}>×</button>
                </li>))}
            </ul>)}
          {unknown.length > 0 && <p className="unknown" role="status">{t.unknown(unknown.join(", "))}</p>}
          {have.length === 0 ? <Intro book={book} onTry={(t) => add(t, true)} last={last.have.map((i) => last.said[i] ?? book.labels[i])}
            onLast={() => { setSaid((s) => ({ ...s, ...last.said })); setUnknown([]); go({ have: last.have, recipe: "" }); }} onForget={() => keep([])} /> : <>
            <fieldset className="shelves">
              <legend className="sr">{t.show}</legend>
              {SHELVES.map((s) => <label key={s}><input type="radio" name="shelf" checked={shelf === s} onChange={() => go({ shelf: s })} /><span>{t.shelves[s]}</span></label>)}
            </fieldset>
            <p className="count" role="status">
              {matches.length === 0 ? t.tooLittle(list(have.map(name))) : t.count(matches.length, ready)}
            </p>
            <Index key={key} book={book} have={have} matches={matches} name={name} open={wild ? "" : shown?.id ?? ""} href={(id) => hashOf(book, { ...place, recipe: id })} onOpen={open} />
            {have.some((i) => !book.search.isStaple(i)) && <section className="joker">
              <h2>{t.wild}</h2>
              <p>{t.wildIntro}</p>
              <a className="dealer" href={hashOf(book, { ...place, recipe: WILD })} aria-current={wild || undefined} onClick={plainClick(() => open(WILD))}>{t.deal}</a>
            </section>}
          </>}
        </section>
        <section className="right" aria-label={wild ? t.wild : have.length || entry ? t.recipe : t.index}>
          {wild ? <WildCard key={key + lang} book={book} have={have} name={name} href={(id) => hashOf(book, { ...place, recipe: id })} onBack={() => go({ recipe: "" })} onOpen={open} /> : shown
            ? <RecipePage key={shown.id + lang} chosen={!!entry} book={book} entry={shown} have={have} name={name} href={(id) => hashOf(book, { ...place, recipe: id })} onBack={() => go({ recipe: "" })} onOpen={open} />
            : !have.length && <Contents book={book} onPick={(i) => go({ have: [i] })} />}
        </section>
      </main>
      {lang === "pl" ? <footer>
        <p>Przepisy pochodzą z <a href="https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents">Wikibooks Cookbook</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) i <a href="https://github.com/ronaldl29/public-domain-recipes">Public Domain Recipes</a>. Napisali je wolontariusze i nikt ich nie sprawdzał na potrzeby tej strony. Sól, pieprz, olej i woda nigdy nie są liczone jako brakujące.</p>
        <p><strong>Nie dla alergików.</strong> Składniki odczytał program i może któryś pominąć. Dziką kartę wymyśla AI i nikt jej nie ugotował. Przed gotowaniem przeczytaj cały przepis.</p>
      </footer> : <footer>
        <p>Recipes come from the <a href="https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents">Wikibooks Cookbook</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) and <a href="https://github.com/ronaldl29/public-domain-recipes">Public Domain Recipes</a>. Volunteers wrote them and nobody has tested them for this page. Salt, pepper, oil and water are never counted as missing.</p>
        <p><strong>Not for allergies.</strong> A program read the ingredients, and it can miss one. A wild card is invented by AI and nobody has cooked it. Read the whole recipe before you cook.</p>
      </footer>}
    </div>
  );
}
