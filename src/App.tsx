import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { loadBook, type Book } from "./data.ts";
import { ErrorPage, type Problem } from "./ErrorPage.tsx";
import { FridgeInput } from "./FridgeInput.tsx";
import { Contents, Index, Intro, plainClick } from "./Index.tsx";
import { recall, remember } from "./memory.ts";
import { RecipePage } from "./RecipePage.tsx";
import { WildCard } from "./WildCard.tsx";
import type { Kind } from "./search.ts";
import { cap, indexForm, list, sameWord, slug } from "./words.ts";

type Shelf = Kind | "all";
const SHELVES: [Shelf, string][] = [["dinner", "Dinner"], ["sweet", "Something sweet"], ["all", "Everything"]];

const WILD = "wild-card"; // opens in the place of a recipe

// The address holds the fridge and the open recipe, so "back" works and a link can be shared.
type Place = { have: number[]; shelf: Shelf; recipe: string };
function readPlace(book: Book): Place {
  const q = new URLSearchParams(location.hash.slice(1)), ids = new Map(book.items.map((x, i) => [slug(x.name), i]));
  const shelf = q.get("in") as Shelf, recipe = q.get("recipe") ?? "";
  const have = (q.get("have") ?? "").split(",").map((s) => ids.get(s)).filter((x): x is number => x !== undefined);
  return { have: [...new Set(have)], shelf: SHELVES.some(([s]) => s === shelf) ? shelf : "dinner", recipe: recipe === WILD || book.byId.has(recipe) ? recipe : "" };
}
function hashOf(book: Book, p: Place) {
  const parts = [p.have.length && "have=" + p.have.map((i) => slug(book.items[i].name)).join(","), p.shelf !== "dinner" && "in=" + p.shelf, p.recipe && "recipe=" + p.recipe];
  return "#" + parts.filter(Boolean).join("&");
}

// On a wide screen both pages of the book are visible, so the best dish is opened right away.
const wide = matchMedia("(min-width: 900px)");
const useWide = () => useSyncExternalStore((f) => { wide.addEventListener("change", f); return () => wide.removeEventListener("change", f); }, () => wide.matches);

export function App() {
  const [book, setBook] = useState<Book | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(() => { setFailed(false); loadBook().then(setBook, () => setFailed(true)); }, []);
  useEffect(load, [load]);
  if (failed) return <ErrorPage problem={{ code: "ERR_BOOK_NOT_DELIVERED", text: "The recipes did not load. Check your connection, then try again.", tips: [] }} button="Try again" onReload={load} />;
  if (!book) return <p className="loading" role="status">Opening the book…</p>;
  return <Kitchen book={book} />;
}

function Kitchen({ book }: { book: Book }) {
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
    const r = book.parser.parse(text), ids = r.found.map((f) => book.search.idOf(f.name)!);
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
    if (asked === "empty") return { code: "ERR_EMPTY_FRIDGE", text: "The fridge answered, but there was nothing in it. Try:", tips: [{ text: "Writing down one thing you have, such as eggs" }, { text: "Checking behind the milk" }] };
    if (asked === "unknown") return { code: "ERR_UNKNOWN_FOOD", text: `This book has never heard of ${list(unknown.map((u) => `“${u}”`))}. Try:`, tips: [{ text: "Another name for the same thing" }, { text: "Checking the spelling" }] };
    if (!stuck) return null;
    const others = shelf === "all" ? 0 : book.search.find(have, "all").length;
    const [one, many] = { dinner: ["dinner", "dinners"], sweet: ["sweet recipe", "sweet recipes"], rest: ["recipe", "recipes"], all: ["recipe", "recipes"] }[shelf];
    return {
      code: help[0] ? "ERR_NO_" + slug(book.labels[help[0].ids[0]]).replace(/-/g, "_").toUpperCase() : "ERR_NOTHING_MATCHES",
      text: `${cap(list(have.map(name)))} took too long to become ${shelf === "sweet" ? "dessert" : "dinner"}. Try:`,
      tips: [
        { text: "Checking behind the milk" },
        ...(have.every((i) => book.search.isStaple(i)) ? [{ text: "Adding some food", note: "salt, pepper, oil and water are always counted as yours" }] : []),
        ...help.map((h) => ({ text: `Adding ${list(h.ids.map((i) => book.labels[i]))}`, note: `finds ${h.recipes} ${h.recipes === 1 ? one : many}`, act: () => { const all = [...have, ...h.ids]; keep(all); go({ have: all }); } })),
        ...(others ? [{ text: "Looking through everything", note: `${others} ${others === 1 ? "recipe" : "recipes"}, not only dinner`, act: () => go({ shelf: "all" }) }] : []),
        ...(have.some((i) => !book.search.isStaple(i)) ? [{ text: "Dealing the wild card", note: "one dish invented by AI", act: () => go({ recipe: WILD }) }] : []),
      ],
    };
  })();

  useEffect(() => { if (focusInput.current && !problem) { input.current?.focus(); focusInput.current = false; } });
  if (problem) return <ErrorPage problem={problem} button="Reload fridge" onReload={() => { focusInput.current = true; setAsked(""); setCalm(key); }} />;

  const ready = matches.filter((m) => !m.missing.length).length;
  return (
    <div className={"book" + (recipe ? " open" : "")}>
      <header>
        <p className="logo"><a href="#" onClick={(e) => { e.preventDefault(); setUnknown([]); go({ have: [], shelf: "dinner", recipe: "" }); }}>404: Dinner not found</a></p>
      </header>
      <main>
        <section className="left" aria-label="Your fridge and the index">
          <h1><label htmlFor="fridge">What’s in your fridge?</label></h1>
          <FridgeInput book={book} taken={have} inputRef={input} onSubmit={add} />
          {have.length > 0 && (
            <ul className="have" aria-label="What you have">
              {have.map((i) => (
                <li key={i}>
                  <mark>{name(i)}</mark>{said[i] && !sameWord(said[i], book.labels[i]) && <small> {book.labels[i]}</small>}
                  <button aria-label={`Remove ${name(i)}`} onClick={() => { const rest = have.filter((x) => x !== i); keep(rest); go({ have: rest, recipe: "" }); }}>×</button>
                </li>))}
            </ul>)}
          {unknown.length > 0 && <p className="unknown" role="status">Not in this book: {unknown.join(", ")}.</p>}
          {have.length === 0 ? <Intro book={book} onTry={(t) => add(t, true)} last={last.have.map((i) => last.said[i] ?? book.labels[i])}
            onLast={() => { setSaid((s) => ({ ...s, ...last.said })); setUnknown([]); go({ have: last.have, recipe: "" }); }} onForget={() => keep([])} /> : <>
            <fieldset className="shelves">
              <legend className="sr">Show</legend>
              {SHELVES.map(([s, label]) => <label key={s}><input type="radio" name="shelf" checked={shelf === s} onChange={() => go({ shelf: s })} /><span>{label}</span></label>)}
            </fieldset>
            <p className="count" role="status">
              {matches.length === 0 ? `Nothing here with only ${list(have.map(name))}. Add one more thing.` : `${matches.length} ${matches.length === 1 ? "dish" : "dishes"}, ${ready || "none"} with nothing missing.`}
            </p>
            <Index key={key} book={book} have={have} matches={matches} name={name} open={wild ? "" : shown?.id ?? ""} href={(id) => hashOf(book, { ...place, recipe: id })} onOpen={open} />
            {have.some((i) => !book.search.isStaple(i)) && <section className="joker">
              <h2>Wild card</h2>
              <p>One dish that is not in this book. An AI invented it, a program checked it, and nobody cooked it.</p>
              <a className="dealer" href={hashOf(book, { ...place, recipe: WILD })} aria-current={wild || undefined} onClick={plainClick(() => open(WILD))}>Deal the wild card</a>
            </section>}
          </>}
        </section>
        <section className="right" aria-label={wild ? "Wild card" : have.length || entry ? "Recipe" : "Index of ingredients"}>
          {wild ? <WildCard key={key} book={book} have={have} name={name} href={(id) => hashOf(book, { ...place, recipe: id })} onBack={() => go({ recipe: "" })} onOpen={open} /> : shown
            ? <RecipePage key={shown.id} chosen={!!entry} book={book} entry={shown} have={have} name={name} href={(id) => hashOf(book, { ...place, recipe: id })} onBack={() => go({ recipe: "" })} onOpen={open} />
            : !have.length && <Contents book={book} onPick={(i) => go({ have: [i] })} />}
        </section>
      </main>
      <footer>
        <p>Recipes come from the <a href="https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents">Wikibooks Cookbook</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) and <a href="https://github.com/ronaldl29/public-domain-recipes">Public Domain Recipes</a>. Volunteers wrote them and nobody has tested them for this page. Salt, pepper, oil and water are never counted as missing.</p>
        <p><strong>Not for allergies.</strong> A program read the ingredients, and it can miss one. A wild card is invented by AI and nobody has cooked it. Read the whole recipe before you cook.</p>
      </footer>
    </div>
  );
}
