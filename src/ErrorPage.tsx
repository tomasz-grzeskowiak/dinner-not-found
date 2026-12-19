// The joke: a calm cookbook that suddenly turns into a browser error. The advice in it is real.
import { t as words } from "./i18n.ts";
import { useEffect, useRef } from "react";

export type Problem = { code: string; text: string; tips: { text: string; note?: string; act?: () => void }[] };

export function ErrorPage({ problem, button, onReload }: { problem: Problem; button: string; onReload: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
    window.scrollTo(0, 0);
    document.body.classList.add("error");
    return () => document.body.classList.remove("error");
  }, []);
  return (
    <main className="crash">
      <svg width="60" height="80" viewBox="0 0 46 62" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <rect x="2" y="2" width="42" height="54" rx="5" />
          <path d="M2 21H44M9 9V14M9 28V36M12 56V60M34 56V60M19 46Q27 39 35 46" />
        </g>
        <circle cx="20" cy="33" r="2" fill="currentColor" /><circle cx="34" cy="33" r="2" fill="currentColor" />
      </svg>
      <h1 ref={title} tabIndex={-1}>{words.unreachable}</h1>
      <p>{problem.text}</p>
      {problem.tips.length > 0 && <ul>{problem.tips.map((t) => <li key={t.text}>{t.act ? <button onClick={t.act}>{t.text}</button> : t.text}{t.note && ` (${t.note})`}</li>)}</ul>}
      <p className="code">{problem.code}</p>
      <button className="reload" onClick={onReload}>{button}</button>
    </main>
  );
}
