// Finds ingredients in a sentence, in English or Polish. Runs in the browser, uses no model.

export type Ingredient = { name: string; used: number; en: string[]; pl: string[] };
export type Found = { name: string; text: string; how: "exact" | "typo" | "model" };
export type Parsed = { lang: "en" | "pl"; found: Found[]; unknown: string[] };
type Lang = "en" | "pl";

const plain = (s: string) => s.replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function stemEn(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && /(oes|ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !/(ss|us)$/.test(w)) return w.slice(0, -1);
  return w;
}

// A light stemmer: enough to make "ogórków", "ogórek" and "ogórki" the same word.
function stemPl(w: string): string {
  for (const end of ["iego", "iemu", "ego", "emu", "ami", "ach", "owi", "ymi", "imi", "ów", "om", "em", "ym", "im", "ej", "ych", "ich"]) {
    if (w.endsWith(end) && w.length - end.length >= 3) { w = w.slice(0, -end.length); break; }
  }
  const cut = w.replace(/[aąeęioóuy]+$/, "");
  if (cut.length >= 2) w = cut;
  if (w.length > 4 || /[^aeiouyąęó]ek$/.test(w)) w = w.replace(/i?ek$/, "k");
  return w.replace(/ó/g, "o");
}

const STEM = { en: stemEn, pl: stemPl };
const words = (s: string) => s.toLowerCase().replace(/[’']s\b/g, "").replace(/[’']/g, "'").match(/[\p{L}\p{N}½¼¾]+(?:'[\p{L}]+)?|[.,;!?:\n]/gu) ?? [];

const NOT_FOOD = {
  en: new Set(("a an and the of some any bit piece half quarter whole rest left leftover leftovers with without from for to in on at my our i we you it is are was that this these those have has had got get " +
    "we've we're you've they they've he she his her their who where when why how if then than so very really quite sad tired hungry end block stick sticks stalk head sprinkle bit bits half-used opened unopened good bad nice " +
    "roast roasted grilled boiled smoked sliced grated ground whole dry sweet hot cold light dark train went home work shop store guests kids need use make cook can could what there there's i've i'm it's about almost nearly going gone limp old fresh stale frozen dried tinned canned chopped minced mashed cooked raw ripe black white red green yellow " +
    "brown big small large little few couple two three four five six seven eight nine ten one dozen handful bunch tin can jar pack packet bag bottle box cup cups splash thumb slice slices expires expire tomorrow today " +
    "yesterday fridge freezer cupboard only just also plus but or not no out last lot lots full empty open opened fillet fillets breast breasts thing something dinner lunch tonight please").split(" ")),
  pl: new Set(("a i oraz z ze w we na do od po dla mam mamy jest są mi się go to ten ta te co zrobić ugotować zostało został została zostały zostal zostalo tylko jeszcze trochę troche pół pol ćwierć resztka resztki resztę reszta " +
    "kawałek kawalek kilka parę pare dwa dwie trzy cztery pięć sześć jeden jedna jedno dużo mało garść pęczek puszka puszki słoik słoika paczka opakowanie butelka szklanka łyżka plaster plasterki główka główki świeży świeże " +
    "stary stare czerstwy czerstwego mrożony mrożone czerwona czerwony biały białego zielony żółty duży mały wczoraj jutro dziś dzisiaj pasta pusta pusty puste pełna pełny wiem chcę chce mogę trzeba zalega leży zalegają smażony pieczony pieczonego gotowany gotowane wędzony wędzona mielony mielona mielone krojone suszone suszony " +
    "filet filety pierś udka pęto kompotu twardo miękko domu sklep dzieci goście szybko dobry dobre lodówka lodówce obiad kolacja ale lub albo nie bez już czy może można jakieś jakiś").split(" ")),
};

// "no onions" ends at the next comma, "I'm out of milk, flour" runs to the end of the sentence or to "but" / "have".
const NO_SHORT = { en: /^(no|without|except)$/, pl: /^(bez|brak|oprócz|prócz)$/ };
const NO_LONG = {
  en: /\b(out of|don't have|do not have|haven't got|have no|missing|don't like|allergic to)$/,
  pl: /(^| )(nie mam|nie ma|nie mamy|skończył\p{L}*( mi)?( się)?|skonczyl\p{L}*( mi)?( sie)?|zabrakło|brakuje( mi)?|nie lubię|nie jem)$/u,
};
const YES = { en: /^(but|have|got|only)$/, pl: /^(ale|mam|mamy|tylko|za)$/ };

function withoutMissing(tokens: string[], lang: Lang): (string | null)[] {
  let mode: "" | "short" | "long" = "";
  return tokens.map((t, i) => {
    const before = tokens.slice(Math.max(0, i - 3), i + 1).join(" ");
    if (NO_LONG[lang].test(before)) { mode = "long"; return null; }
    if (NO_SHORT[lang].test(t)) { mode = mode || "short"; return null; }
    if (/^[.;!?\n]$/.test(t) || YES[lang].test(t) || (mode === "short" && t === ",")) { mode = ""; return null; }
    return mode || /^[,:]$/.test(t) ? null : t;
  });
}

// "ziemniaków brak": the negation comes after the ingredient, so it clears the words back to the last comma.
function clearBefore(tokens: string[]): string[] {
  const out = [...tokens];
  tokens.forEach((t, i) => {
    if (t !== "brak" || (tokens[i + 1] && !/^[.,;!?\n]$/.test(tokens[i + 1]))) return;
    for (let k = i; k >= 0 && !/^[.,;!?:\n]$/.test(out[k]) && !/^(i|ale|oraz)$/.test(out[k]); k--) out[k] = ",";
  });
  return out;
}

// "turkey mince" is turkey, not beef: these words only count when no ingredient stands right before them.
const CUT = /^(mince|steaks?|chops?|rolls?|buns?|stew)$/;

function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const ra = a.slice(i), rb = b.slice(i);
  return ra.slice(1) === rb.slice(1) || ra === rb.slice(1) || ra.slice(1) === rb ||
    (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}

export class Parser {
  private index: Record<Lang, Map<string, string>> = { en: new Map(), pl: new Map() };
  private loose: Record<Lang, Map<string, string>> = { en: new Map(), pl: new Map() };
  private longest = 1;

  constructor(ingredients: Ingredient[]) {
    for (const lang of ["en", "pl"] as const) {
      for (const item of ingredients) { // the most used ingredient comes first and wins a shared name
        for (const alias of item[lang]) {
          const key = words(alias).map(STEM[lang]).join(" ");
          if (!key) continue;
          this.longest = Math.max(this.longest, key.split(" ").length);
          if (!this.index[lang].has(key)) this.index[lang].set(key, item.name);
          if (!this.loose[lang].has(plain(key))) this.loose[lang].set(plain(key), item.name);
        }
      }
    }
  }

  /** Reads the sentence in both languages and keeps the better reading. If they are equal, the language of the page decides. */
  parse(sentence: string, page: Lang = "en"): Parsed {
    const en = this.read(sentence, "en"), pl = this.read(sentence, "pl");
    const score = (p: Parsed) => p.found.length - p.unknown.length - p.found.filter((f) => f.how === "typo").length / 100 + (p.lang === page ? 0.001 : 0);
    return score(pl) > score(en) ? pl : en;
  }

  read(sentence: string, lang: Lang, recipe = false): Parsed {
    const all = words(sentence);
    // A recipe line has no "I'm out of", and its words are spelled well enough to skip typo guessing.
    const tokens = !recipe ? withoutMissing(lang === "pl" ? clearBefore(all) : all, lang) : all.map((t) => (/^[.,;!?:\n]$/.test(t) ? null : t));
    let last = -1; // where the previous ingredient ended
    const found: Found[] = [], unknown: string[] = [];
    const add = (name: string, text: string, how: Found["how"]) => {
      if (!found.some((f) => f.name === name)) found.push({ name, text, how });
    };
    for (let i = 0; i < tokens.length; ) {
      if (tokens[i] === null || (last === i && CUT.test(tokens[i]!))) { i++; continue; }
      let used = 0;
      for (let n = Math.min(this.longest, tokens.length - i); n > 0 && !used; n--) {
        const part = tokens.slice(i, i + n);
        if (part.includes(null)) continue;
        const key = part.map((t) => STEM[lang](t!)).join(" ");
        const name = this.index[lang].get(key) ?? this.loose[lang].get(plain(key));
        if (name && !(n === 1 && NOT_FOOD[lang].has(part[0]!))) { add(name, part.join(" "), "exact"); used = n; last = i + n; }
      }
      if (!used) {
        const t = tokens[i]!;
        if (!NOT_FOOD[lang].has(t) && !/^[\d½¼¾]/.test(t) && t.length > 2) {
          const name = !recipe && t.length >= 6 ? this.typo(STEM[lang](t), lang) : undefined;
          if (name) add(name, t, "typo"); else unknown.push(t);
        }
        used = 1;
      }
      i += used;
    }
    // "two cloves of garlic" is garlic, not the spice
    if (/\bcloves?( of)?( \p{L}+)? garlic|garlic,? cloves?/iu.test(sentence)) found.splice(0, found.length, ...found.filter((f) => f.name !== "Clove"));
    return { lang, found, unknown };
  }

  private typo(stem: string, lang: Lang): string | undefined {
    const s = plain(stem);
    if (s.length < 5) return undefined; // short words are one letter away from too many others
    for (const [key, name] of this.loose[lang]) if (key.length >= 4 && oneEdit(s, key)) return name;
    return undefined;
  }
}
