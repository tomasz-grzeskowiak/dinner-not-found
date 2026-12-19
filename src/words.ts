import { lang, t } from "./i18n.ts";

/** Lower case, without accents: "Żółty ser" and "zolty ser" are the same to a search. */
export const plain = (s: string) => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const list = (w: string[]) => (w.length < 2 ? w.join("") : w.slice(0, -1).join(", ") + t.and + w.at(-1));

/** "egg" and "eggs", or "half a courgette" and "courgette": no need to explain one with the other. */
export function sameWord(a: string, b: string) {
  const one = (s: string) => s.toLowerCase().replace(/ies$/, "y").replace(/(es|s)$/, "");
  if (one(a).includes(one(b)) || one(b).includes(one(a))) return true;
  if (lang === "en") return false;
  const x = plain(a).split(" "), y = plain(b).split(" "); // "jajko" and "jajka" differ only in the ending
  return x.length === y.length && x.every((w, i) => { const stem = Math.max(3, Math.min(w.length, y[i].length) - 2); return w.slice(0, stem) === y[i].slice(0, stem); });
}

/** Polish changes word endings, and an index does not: "ryżu" is listed as "ryż". English words stay as typed. */
export function indexForm(typed: string, names: { en: string[]; pl: string[] }) {
  const t = plain(typed), shared = (w: string) => { const p = plain(w); let n = 0; while (n < t.length && p[n] === t[n]) n++; return n; };
  if ([...names.en, ...names.pl].some((w) => plain(w) === t)) return typed;
  const best = [...names.pl].sort((a, b) => shared(b) - shared(a) || a.length - b.length)[0], same = best ? shared(best) : 0;
  return same >= 3 && same >= t.length / 2 && names.en.every((w) => shared(w) < same) ? best : typed;
}
