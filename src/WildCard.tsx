import { useEffect, useRef, useState } from "react";
import { closest, type Card } from "./card.ts";
import { loadDeck, type Book } from "./data.ts";
import { plainClick } from "./Index.tsx";
import { deal, liveState } from "./live.ts";
import { compare, suited, type Deck } from "./wild.ts";
import { list } from "./words.ts";

type Props = { book: Book; have: number[]; name: (i: number) => string; href: (id: string) => string; onBack: () => void; onOpen: (id: string) => void };
type Live = { is: "idle" } | { is: "loading"; share: number } | { is: "inventing" } | { is: "card"; card: Card } | { is: "blank"; problems: string[] } | { is: "failed" };

// Fixed text, never written by the model. Source: FDA, linked below. Celsius added here, rounded.
const HEAT: [string, string[]][] = [
  ["Poultry: 165°F (74°C) inside.", ["Chicken", "Turkey", "Duck", "Goose", "Quail"]],
  ["Ground meat and sausage: 160°F (71°C) inside.", ["Sausage", "Kielbasa", "Meat"]],
  ["Beef, pork, veal and lamb: 145°F (63°C) inside, then 3 minutes of rest. Ground: 160°F (71°C).", ["Beef", "Pork", "Veal", "Lamb and Mutton", "Ham"]],
  ["Fish: 145°F (63°C) inside, or until it is opaque and comes apart easily with a fork.", ["Fish", "Salmon", "Cod", "Haddock", "Trout", "Tilapia", "Catfish", "Mackerel", "Herring", "Sardine", "Hake", "Halibut", "Tuna"]],
  ["Shrimp, crab and lobster: until the flesh is pearly and opaque.", ["Shrimp", "Crab", "Lobster", "Crawfish"]],
  ["Eggs: until the yolk and the white are firm.", ["Egg"]],
];
const day = (iso: string) => new Date(iso + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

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
    document.title = "Wild card · 404: Dinner not found";
    return () => { here = false; stop.current?.abort(); document.title = "404: Dinner not found"; };
  }, [book]);
  const saved = deck ? suited(deck, have, book) : [], old = saved[n % (saved.length || 1)], card = live.is === "card" ? live.card : old?.card;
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
      <button className="back" onClick={onBack}>← Back to the index</button>
      {failed && <p className="note">The cards did not load. Check your connection and open this page again.</p>}
      {!failed && !deck && <p className="note" role="status">Shuffling…</p>}
      {deck && <div className="deal">
        {live.is === "blank" && <div role="status"><p><strong>The card was blank.</strong> The AI tried twice, and the check turned both dishes down. The last one had this wrong:</p><ul>{live.problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
        {live.is === "failed" && <p role="status"><strong>The AI in your browser stopped before it finished.</strong> You can try again.</p>}
        {live.is === "loading" && <p role="status">Chrome is downloading its AI model: {Math.round(live.share * 100)}%. It can take several minutes.</p>}
        {live.is === "inventing" && <p role="status">Inventing a dish and checking it. On a fast laptop this takes about 10 seconds, elsewhere longer.</p>}
        <p className="buttons">
          {busy ? <button onClick={cancel}>Stop</button> : <>
            {fridge.length > 0 && can === "ready" && <button className="main" onClick={invent}>{live.is === "idle" ? "Invent one for my fridge" : "Invent another"}</button>}
            {fridge.length > 0 && can === "download" && <button className="main" onClick={invent}>Download the AI and invent one</button>}
            {live.is !== "idle" && saved.length > 0 && <button onClick={() => setLive({ is: "idle" })}>Back to the earlier cards</button>}
            {live.is === "idle" && saved.length > 1 && <button onClick={() => setN(n + 1)}>Another earlier card</button>}
          </>}
        </p>
        {!busy && fridge.length > 0 && can === "ready" && <p className="small">This uses the AI built into your Chrome. Your fridge does not leave this computer.</p>}
        {!busy && fridge.length > 0 && can === "download" && <p className="small">Your Chrome can invent a dish for exactly your fridge, but it has to download an AI model of several GB first. It stays in Chrome, and your fridge does not leave this computer.</p>}
        {can === "none" && <p className="small">A new dish for exactly your fridge needs desktop Chrome with its built-in AI. This browser does not have it.</p>}
      </div>}
      {deck && !card && <><h2 ref={title} tabIndex={-1}>No earlier card uses your food</h2><p className="note">Add one more thing to your fridge, and there may be one.</p></>}
      {card && dish(card)}
    </article>
  );

  function dish(card: Card) {
    const { used, missing } = compare(card, have, book), near = closest(card, book), names = new Set(card.ingredients.map((x) => x.name));
    const heat = HEAT.filter(([, foods]) => foods.some((f) => names.has(f)) && !card.ingredients.some((x) => x.ready && foods.includes(x.name)));
    const mine = (food: string) => { const i = book.search.idOf(food); return i !== undefined && used.includes(i); };
    return <>
      <p className="stamp">Nobody cooked this</p>
      <h2 ref={title} tabIndex={-1}>{card.title}</h2>
      <p className="sub">{live.is === "card" ? "Invented by AI just now, for your fridge." : `Invented by AI. Dealt earlier, on ${day(old!.dealt)}, for a fridge with ${list(old!.fridge.map((f) => book.labels[book.search.idOf(f)!]))}.`}</p>
      {have.length > 0 && <p className="verdict">{missing.length ? `You only need ${list(missing.map((i) => book.labels[i]))}.` : "You have everything."}</p>}
      <p className="facts">Serves: 2</p>
      <div className="columns">
        <div className="what"><h3 className="sr">Ingredients</h3><ul>{card.ingredients.map((x) => <li key={x.name}>{mine(x.name) ? <mark>{x.said}</mark> : x.said}</li>)}</ul></div>
        <div className="how"><h3 className="sr">Steps</h3><ol>{card.steps.map((s, k) => <li key={k}>{s.text}</li>)}</ol></div>
      </div>
      {heat.length > 0 && <div className="heat"><h3>Cook it until it is safe</h3><ul>{heat.map(([t]) => <li key={t}>{t}</li>)}</ul><p>From the <a href="https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling">FDA’s table</a>, not from the AI.</p></div>}
      <p className="source">A program checked that every ingredient is used, that the amounts are like those in real recipes, and that raw meat, fish and eggs are cooked. It cannot check the taste.{near && near.share >= 0.5 && <> The closest real recipe is <a href={href(near.id)} onClick={plainClick(() => onOpen(near.id))}>{near.title}</a>.</>}</p>
    </>;
  }
}
