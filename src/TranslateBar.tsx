// Shown only on the Polish page, above a text that is in English.
import type { useTranslation } from "./translate.ts";

export function TranslateBar({ tr }: { tr: ReturnType<typeof useTranslation> }) {
  if (tr.can === "asking") return null;
  if (tr.can === "no") return <p className="small translate">Ten przepis jest po angielsku. Przetłumaczyć go może przeglądarka, jeśli ma taką funkcję (w Chrome: menu, „Przetłumacz”).</p>;
  const s = tr.state;
  return <div className="translate">
    {s.is === "failed" && <p role="status">Tłumaczenie się nie udało, więc przepis zostaje po angielsku. Można spróbować ponownie albo użyć tłumacza przeglądarki (w Chrome: menu, „Przetłumacz”).</p>}
    {s.is === "working" ? <p role="status">{s.share < 1 ? `Chrome pobiera słownik: ${Math.round(s.share * 100)}%.` : "Tłumaczę…"}</p>
      : <p className="buttons"><button onClick={s.is === "on" ? tr.original : tr.start}>{s.is === "on" ? "Pokaż oryginał" : "Przetłumacz przepis"}</button></p>}
    <p className="small">{s.is === "on" ? `Tłumaczenie maszynowe, może zawierać błędy.${tr.kept ? " Linie, w których tłumacz zmienił liczbę lub miarę, zostają po angielsku." : ""}` : "Ten przepis jest po angielsku. Tłumaczy go Chrome, na tym urządzeniu."}</p>
  </div>;
}
