import { useEffect, useRef, useState } from "react";
import { closest, type Card } from "./card.ts";
import { called, loadDeck, type Book } from "./data.ts";
import { lang, t, wrong } from "./i18n.ts";
import { plainClick } from "./Index.tsx";
import { deal, liveState } from "./live.ts";
import { TranslateBar } from "./TranslateBar.tsx";
import { useTranslation } from "./translate.ts";
import { compare, suited, type Deck } from "./wild.ts";
import { list } from "./words.ts";

type Props = { book: Book; have: number[]; name: (i: number) => string; href: (id: string) => string; onBack: () => void; onOpen: (id: string) => void };
type Live = { is: "idle" } | { is: "loading"; share: number } | { is: "inventing" } | { is: "card"; card: Card } | { is: "blank"; problems: string[] } | { is: "failed" };

const HEAT: [keyof typeof t.safe, string[]][] = [
  ["poultry", ["Chicken", "Turkey", "Duck", "Goose", "Quail"]],
  ["ground", ["Sausage", "Kielbasa", "Meat"]],
  ["meat", ["Beef", "Pork", "Veal", "Lamb and Mutton", "Ham"]],
  ["fish", ["Fish", "Salmon", "Cod", "Haddock", "Trout", "Tilapia", "Catfish", "Mackerel", "Herring", "Sardine", "Hake", "Halibut", "Tuna"]],
  ["shrimp", ["Shrimp", "Crab", "Lobster", "Crawfish"]],
  ["eggs", ["Egg"]],
];
const day = (iso: string) => new Date(iso + "T12:00").toLocaleDateString(t.locale, { day: "numeric", month: "long", year: "numeric" });

export function WildCard({ book, have, name, href, onBack, onOpen }: Props) {
  const [deck, setDeck] = useState<Deck | null>(null), [failed, setFailed] = useState(false);
  const [n, setN] = useState(0), [can, setCan] = useState<"asking" | "ready" | "download" | "none">("asking"), [live, setLive] = useState<Live>({ is: "idle" });
  const title = useRef<HTMLHeadingElement>(null), page = useRef<HTMLElement>(null), stop = useRef<AbortController>(undefined);
  const fridge = have.filter((i) => !book.search.isStaple(i));

  useEffect(() => {
    let here = true;
    loadDeck(book).then((d) => here && setDeck(d), () => here && setFailed(true));
    liveState().then((s) => here && setCan(s));
    if (matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
    document.title = t.wild + " · 404: Dinner not found";
    return () => { here = false; stop.current?.abort(); document.title = "404: Dinner not found"; };
  }, [book]);
  const saved = deck ? suited(deck, have, book) : [], old = saved[n % (saved.length || 1)], card = live.is === "card" ? live.card : old?.card;
  const tr = useTranslation(live.is === "card" ? [live.card.title, ...live.card.ingredients.map((x) => x.said ?? x.name), ...live.card.steps.map((s) => s.text)] : []); // a new card is in English
  useEffect(() => {
    if (!deck) return;
    title.current?.focus({ preventScroll: true });
    // The button that opens the card is at the end of the index, so the top of the card may be out of sight.
    if (page.current!.getBoundingClientRect().top < 0) page.current!.scrollIntoView();
    page.current!.scrollTop = 0;
  }, [deck, card]);

  const invent = async () => {
    if (!deck) return;
    const c = (stop.current = new AbortController());
    setLive(can === "download" ? { is: "loading", share: 0 } : { is: "inventing" });
    try {
      const r = await deal(fridge.map((i) => book.items[i].name), book, deck.amounts, { signal: c.signal, onDownload: (share) => !c.signal.aborted && setLive(share < 1 ? { is: "loading", share } : { is: "inventing" }) });
      if (c.signal.aborted) return;
      setCan("ready");
      setLive("card" in r ? { is: "card", card: r.card } : { is: "blank", problems: r.problems });
    } catch { if (!c.signal.aborted) setLive({ is: "failed" }); }
  };
  const cancel = () => { stop.current?.abort(); setLive({ is: "idle" }); };
  const busy = live.is === "loading" || live.is === "inventing";

  return (
    <article className="wild" ref={page}>
      <button className="back" onClick={onBack}>{t.back}</button>
      {failed && <p className="note">{t.cardsNotLoaded}</p>}
      {!failed && !deck && <p className="note" role="status">{t.shuffling}</p>}
      {deck && <div className="deal">
        {live.is === "blank" && <div role="status"><p><strong>{t.blank}</strong> {t.blankWhy}</p><ul>{live.problems.map((p) => <li key={p}>{wrong(p, (food) => book.labels[book.search.idOf(food) ?? -1] ?? food)}</li>)}</ul></div>}
        {live.is === "failed" && <p role="status"><strong>{t.stopped}</strong> {t.again}</p>}
        {live.is === "loading" && <p role="status">{t.loading(Math.round(live.share * 100))}</p>}
        {live.is === "inventing" && <p role="status">{t.inventing}</p>}
        <p className="buttons">
          {busy ? <button onClick={cancel}>{t.stop}</button> : <>
            {fridge.length > 0 && can === "ready" && <button className="main" onClick={invent}>{live.is === "idle" ? t.invent : t.another}</button>}
            {fridge.length > 0 && can === "download" && <button className="main" onClick={invent}>{t.download}</button>}
            {live.is !== "idle" && saved.length > 0 && <button onClick={() => setLive({ is: "idle" })}>{t.earlier}</button>}
            {live.is === "idle" && saved.length > 1 && <button onClick={() => setN(n + 1)}>{t.next}</button>}
          </>}
        </p>
        {!busy && fridge.length > 0 && can === "ready" && <p className="small">{t.usesChrome}</p>}
        {!busy && fridge.length > 0 && can === "download" && <p className="small">{t.needsDownload}</p>}
        {can === "none" && <p className="small">{t.needsChrome}</p>}
      </div>}
      {deck && !card && <><h2 ref={title} tabIndex={-1}>{t.noCard}</h2><p className="note">{t.noCardTip}</p></>}
      {card && dish(card)}
    </article>
  );

  function dish(card: Card) {
    const { used, missing } = compare(card, have, book), near = closest(card, book), names = new Set(card.ingredients.map((x) => x.name));
    const heat = HEAT.filter(([, foods]) => foods.some((f) => names.has(f)) && !card.ingredients.some((x) => x.ready && foods.includes(x.name)));
    const mine = (food: string) => { const i = book.search.idOf(food); return i !== undefined && used.includes(i); };
    const pl = lang === "pl" && live.is !== "card" ? old?.pl : undefined, written = pl || tr.on ? undefined : "en";
    return <>
      <p className="stamp">{t.stamp}</p>
      <h2 ref={title} tabIndex={-1} lang={written}>{pl?.title ?? tr.say(card.title)}</h2>
      <p className="sub">{live.is === "card" ? t.justNow : t.dealt(day(old!.dealt), list(old!.fridge.map((f) => book.labels[book.search.idOf(f)!])))}</p>
      {have.length > 0 && <p className="verdict">{missing.length ? t.only(list(missing.map((i) => book.labels[i]))) : t.all}</p>}
      {lang !== "en" && live.is === "card" && <TranslateBar tr={tr} />}
      <p className="facts">{t.serves}: 2</p>
      <div className="columns" lang={written}>
        <div className="what"><h3 className="sr">{t.ingredients}</h3><ul>{card.ingredients.map((x, k) => { const line = pl?.lines[k] ?? tr.say(x.said ?? x.name); return <li key={x.name}>{mine(x.name) ? <mark>{line}</mark> : line}</li>; })}</ul></div>
        <div className="how"><h3 className="sr">{t.steps}</h3><ol>{card.steps.map((s, k) => <li key={k}>{pl?.steps[k] ?? tr.say(s.text)}</li>)}</ol></div>
      </div>
      {heat.length > 0 && <div className="heat"><h3>{t.heat}</h3><ul>{heat.map(([k]) => <li key={k}>{t.safe[k]}</li>)}</ul><p>{lang === "pl"
        ? <>Z <a href="https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling">tabeli FDA</a>, amerykańskiego urzędu do spraw żywności, a nie od AI.</>
        : <>From the <a href="https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling">FDA’s table</a>, not from the AI.</>}</p></div>}
      <p className="source">{t.checked}{near && near.share >= 0.5 && <> {t.closest} <a href={href(near.id)} onClick={plainClick(() => onOpen(near.id))}>{called(book.byId.get(near.id)!).title}</a>.</>}</p>
    </>;
  }
}
