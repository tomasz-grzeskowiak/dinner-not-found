import { useId, useState, type KeyboardEvent, type RefObject } from "react";
import type { Book } from "./data.ts";
import { t } from "./i18n.ts";
import { suggest } from "./suggest.ts";
import { sameWord } from "./words.ts";

type Props = { book: Book; taken: number[]; inputRef: RefObject<HTMLInputElement | null>; onSubmit: (text: string) => void };

export function FridgeInput({ book, taken, inputRef, onSubmit }: Props) {
  const [text, setText] = useState(""), [active, setActive] = useState(-1), [open, setOpen] = useState(false), box = useId();
  const options = open ? suggest(book, text, taken) : [];

  const choose = (n: number) => {
    const o = options[n];
    setText(text.slice(0, o.from) + o.word + ", ");
    setActive(-1);
    inputRef.current?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!options.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % options.length : (a <= 0 ? options.length : a) - 1));
    } else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  };

  return (
    <form className="fridge" onSubmit={(e) => { e.preventDefault(); onSubmit(text); setText(""); setOpen(false); setActive(-1); }}>
      <div className="line">
        <input id="fridge" ref={inputRef} value={text} placeholder={taken.length ? t.more : t.example}
          autoComplete="off" autoCapitalize="none" spellCheck={false} role="combobox" aria-autocomplete="list" aria-controls={box}
          aria-expanded={options.length > 0} aria-activedescendant={active >= 0 ? `${box}-${active}` : undefined}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }} onBlur={() => setOpen(false)} onKeyDown={onKeyDown} />
        <button type="submit">{t.lookUp}</button>
      </div>
      <ul id={box} role="listbox" aria-label={t.suggestions} hidden={!options.length}>
        {options.map((o, n) => (
          <li key={o.id} id={`${box}-${n}`} role="option" aria-selected={n === active} onMouseDown={(e) => { e.preventDefault(); choose(n); }}>
            {o.word}{!sameWord(o.word, book.labels[o.id]) && <small> {book.labels[o.id]}</small>}
          </li>))}
      </ul>
    </form>
  );
}
