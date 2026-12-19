/** Lower case, without accents: "Żółty ser" and "zolty ser" are the same to a search. */
export const plain = (s: string) => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const list = (w: string[]) => (w.length < 2 ? w.join("") : w.slice(0, -1).join(", ") + " and " + w.at(-1));

/** "egg" and "eggs", or "half a courgette" and "courgette": no need to explain one with the other. */
export function sameWord(a: string, b: string) {
  const one = (s: string) => s.toLowerCase().replace(/ies$/, "y").replace(/(es|s)$/, "");
  return one(a).includes(one(b)) || one(b).includes(one(a));
}

/** Polish changes word endings, and an index does not: "ryżu" is listed as "ryż". English words stay as typed. */
export function indexForm(typed: string, names: { en: string[]; pl: string[] }) {
  const t = plain(typed), shared = (w: string) => { const p = plain(w); let n = 0; while (n < t.length && p[n] === t[n]) n++; return n; };
  if ([...names.en, ...names.pl].some((w) => plain(w) === t)) return typed;
  const best = [...names.pl].sort((a, b) => shared(b) - shared(a) || a.length - b.length)[0], same = best ? shared(best) : 0;
  return same >= 3 && same >= t.length / 2 && names.en.every((w) => shared(w) < same) ? best : typed;
}
