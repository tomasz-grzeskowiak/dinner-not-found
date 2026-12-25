// Finds recipes for the ingredients you have. No server: the whole index is in the browser.
import type { Ingredient } from "./parse.ts";

export type Kind = "dinner" | "sweet" | "rest";
export type Entry = { n: number; id: string; title: string; sub: string; kind: Kind; pl?: { title: string; sub: string }; lines: { optional: boolean; all: boolean; any: number[] }[] };
export type Match = { entry: Entry; used: number[]; missing: number[][]; under: number; versions: Entry[] };

/** "Crêpes II" and "Crêpes III" are versions of one dish, and so are "Yorkshire Pudding" and "Yorkshire Puddings". */
export const dish = (title: string) => title.replace(/ (I|II|III|IV|V|VI|VII|VIII|IX|X)$/, "").toLowerCase().replace(/s$/, "");

// Assumed to be in every kitchen. The page says so.
export const STAPLES = ["Salt", "Pepper", "Water", "Vegetable Oil", "Olive Oil", "Oil and Fat", "Cooking Spray"];
// Two missing things is a quick trip to the shop. A third is allowed only for an ingredient that has nothing better.
const NEAR = 2, FAR = 3;
const COMMON = 600; // used in more recipes than this, like eggs or onions: says little about a dish

const KIND: Record<string, Kind> = { d: "dinner", s: "sweet", r: "rest" };
export function readIndex(raw: [string, string, string, string, number[][]][]): Entry[] {
  return raw.map(([id, title, sub, k, lines], n) => ({ n, id, title, sub, kind: KIND[k], lines: lines.map(([o, a, ...any]) => ({ optional: !!o, all: !!a, any: any.filter((x) => x >= 0) })) }));
}

export class Search {
  private entries: Entry[];
  private items: Ingredient[];
  private id: Map<string, number>;
  private staples: Set<number>;
  private helps = new Map<number, number[]>(); // ingredient -> what it can stand in for

  constructor(entries: Entry[], items: Ingredient[], standsIn: Record<string, string[]>) {
    this.entries = entries;
    this.items = items;
    this.id = new Map(items.map((x, i) => [x.name, i]));
    this.staples = new Set(STAPLES.map((s) => this.id.get(s)!));
    for (const [wanted, others] of Object.entries(standsIn)) for (const o of others) {
      const a = this.id.get(o), b = this.id.get(wanted);
      if (a !== undefined && b !== undefined) this.helps.set(a, [...(this.helps.get(a) ?? []), b]);
    }
  }

  idOf(name: string) { return this.id.get(name); }
  isStaple(i: number) { return this.staples.has(i); }

  /** wanted ingredient -> the ingredient you have that covers it */
  private cover(have: number[]): Map<number, number> {
    const c = new Map<number, number>();
    for (const h of have) for (const w of this.helps.get(h) ?? []) c.set(w, h);
    for (const h of have) c.set(h, h);
    return c;
  }

  private check(e: Entry, cover: Map<number, number>) {
    const used = new Set<number>(), missing: number[][] = [], seen = new Set<number>();
    const ok = (i: number) => cover.has(i) || this.staples.has(i);
    for (const l of e.lines) {
      for (const i of l.any) { const h = cover.get(i); if (h !== undefined && (h === i || !l.optional)) used.add(h); }
      if (l.optional) continue;
      if (!l.any.length) { missing.push([]); continue; }
      if (l.all) { for (const i of l.any) if (!ok(i) && !seen.has(i)) { seen.add(i); missing.push([i]); } }
      else if (!l.any.some(ok)) { const first = l.any[0]; if (!seen.has(first)) { seen.add(first); missing.push(l.any); } }
    }
    return { used: [...used], missing };
  }

  /** Everything you can cook, best first. */
  find(have: number[], kind: Kind | "all" = "all"): Match[] {
    const all = this.within(have, kind, FAR), near = all.filter((m) => m.missing.length <= NEAR), served = new Set(near.flatMap((m) => m.used));
    return all.filter((m) => m.missing.length <= NEAR || m.used.some((i) => !served.has(i)));
  }

  missingFor(e: Entry, have: number[]): number[][] { return this.check(e, this.cover(have)).missing; }
  /** The ingredient of yours that covers this one, itself included. */
  covers(i: number, have: number[]): number | undefined { return this.cover(have).get(i); }

  private within(have: number[], kind: Kind | "all", max: number): Match[] {
    const cover = this.cover(have), best = new Map<string, Match & { score: number }>();
    for (const e of this.entries) {
      if (kind !== "all" && e.kind !== kind) continue;
      const { used, missing } = this.check(e, cover);
      const main = used.filter((i) => !this.staples.has(i));
      if (!main.length || missing.length > max) continue;
      // Listed under your least common ingredient: "courgette" says more about a dish than "egg".
      const under = main.reduce((a, b) => (this.items[b].used < this.items[a].used ? b : a));
      const score = main.reduce((s, i) => s + (this.items[i].used > COMMON ? 0.7 : 1), 0) - 0.8 * missing.length;
      const key = dish(e.title), old = best.get(key), m = { entry: e, used: main, missing, under, score, versions: [] as Entry[] };
      if (!old) best.set(key, m);
      else if (score > old.score) best.set(key, { ...m, versions: [...old.versions, old.entry] });
      else old.versions.push(e);
    }
    return [...best.values()].sort((a, b) => b.score - a.score || a.missing.length - b.missing.length || a.entry.title.localeCompare(b.entry.title));
  }

  /** The smallest thing to add so that a dish with your ingredients comes within reach. Used on the error page. */
  unlock(have: number[], kind: Kind | "all" = "all", top = 2): { ids: number[]; recipes: number }[] {
    const near = this.within(have, kind, FAR + 3).filter((m) => m.missing.every((x) => x.length)), least = Math.min(...near.map((m) => m.missing.length));
    const sets = new Map<string, { ids: number[]; count: number; common: number }>();
    for (const m of near) if (m.missing.length === least) for (const ids of choose(m.missing.map((x) => x[0]), least - FAR)) {
      const key = ids.sort((a, b) => a - b).join(), old = sets.get(key);
      sets.set(key, { ids, count: (old?.count ?? 0) + 1, common: Math.min(...ids.map((i) => this.items[i].used)) });
    }
    // The set that helps most dishes; between equals, the one made of more common things.
    return [...sets.values()].sort((a, b) => b.count - a.count || b.common - a.common).slice(0, top)
      .map(({ ids }) => ({ ids, recipes: this.find([...have, ...ids], kind).filter((m) => m.used.some((u) => have.includes(u))).length }));
  }
}

/** Every way to pick n things from a list. */
const choose = (x: number[], n: number): number[][] => (n <= 0 ? [[]] : x.flatMap((first, i) => choose(x.slice(i + 1), n - 1).map((rest) => [first, ...rest])));
