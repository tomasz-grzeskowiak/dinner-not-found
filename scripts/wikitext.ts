// Turns Wikibooks markup into plain text. Only what the recipes really use.
const round = (n: number) => String(Math.round(n));

function template(body: string): string {
  const parts = body.split("|").map((p) => p.trim());
  const name = parts[0].toLowerCase(), args = parts.slice(1).filter((p) => !/^[a-z]+\s*=/i.test(p));
  if (name === "convert" || name === "cvt") {
    const [value, unit] = args, range = /^(-|–|to|and|or|by|x)$/.test(args[1] ?? "");
    const v = range ? `${args[0]}–${args[2]}` : value, u = range ? args[3] : unit;
    if (!v || !u) return value ?? "";
    const n = Number(v);
    if (/^°?F$/.test(u)) return Number.isFinite(n) ? `${v} °F (${round((n - 32) / 1.8)} °C)` : `${v} °F`;
    if (/^°?C$/.test(u)) return Number.isFinite(n) ? `${v} °C (${round(n * 1.8 + 32)} °F)` : `${v} °C`;
    return `${v} ${u}`;
  }
  if (name.startsWith("#invoke:temperature")) {
    const n = Number(args.find((a) => /^-?\d/.test(a)));
    return Number.isFinite(n) ? `${n} °F (${round((n - 32) / 1.8)} °C)` : "";
  }
  if (name === "fraction" || name === "frac") return args.length === 3 ? `${args[0]} ${args[1]}/${args[2]}` : args.join("/");
  if (name === "lang" || name === "w" || name === "nowrap" || name === "clarify") return args.at(-1) ?? "";
  if (name === "g" || name === "kg") return args[0] ? `${args[0]} ${name}` : "";
  return "";
}

/** Resolves every template, inner ones first, and hands back the recipe summary separately. */
export function expand(text: string): { text: string; summary: string } {
  let summary = "";
  text = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<nowiki>|<\/nowiki>/gi, "").replace(/\{\{!\}\}/g, "");
  for (let i = 0; i < 8 && /\{\{[^{}]*\}\}/.test(text); i++) text = text.replace(/\{\{([^{}]*)\}\}/g, (_, b: string) => {
    if (/^\s*recipe ?summary/i.test(b)) { summary ||= b; return ""; }
    return template(b);
  });
  return { text, summary };
}

export function clean(s: string): string {
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "").replace(/<gallery[\s\S]*?<\/gallery>/gi, "");
  s = s.replace(/^[ \t]*(?:File|Image):[^|\n]*\|(?:alt=[^|\n]*\|)?[ \t]*(?:(?:step )?\d+[.:)][ \t]*)?/gim, "").replace(/^[ \t]*(?:File|Image):[^|\n]*$/gim, ""); // pictures in a row: keep only what is written under them
  s = s.replace(/<sup>(\d+)<\/sup>\s*[⁄/]\s*<sub>(\d+)<\/sub>/gi, "$1/$2").replace(/<math>[\s\S]*?<\/math>/gi, "");
  for (let i = 0; i < 5 && /\{\{[^{}]*\}\}/.test(s); i++) s = s.replace(/\{\{([^{}]*)\}\}/g, (_, b) => template(b));
  for (let i = 0; i < 4; i++) s = s.replace(/\[\[(?:File|Image):(?:[^[\]]|\[\[[^\]]*\]\])*\]\]/gi, "");
  s = s.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, (_, t) => t.replace(/^:?(?:cookbook|w|wikipedia):/i, ""));
  s = s.replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, "$1").replace(/\[?https?:\/\/\S+\]?/g, "");
  s = s.replace(/'{2,}/g, "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/__\w+__/g, "");
  return s.replace(/&nbsp;/g, " ").replace(/&deg;/g, "°").replace(/&frac12;/g, "½").replace(/&frac14;/g, "¼").replace(/&frac34;/g, "¾").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—").replace(/&amp;/g, "&").replace(/&#?\w+;/g, " ")
    .replace(/\s+/g, " ").replace(/\s+([,.;:)])/g, "$1").replace(/\(\s*[,;]?\s*\)/g, "").trim();
}

export type Section = { level: number; title: string; lines: string[] };
export function sections(text: string): Section[] {
  const out: Section[] = [{ level: 1, title: "", lines: [] }];
  for (const line of text.replace(/<!--[\s\S]*?-->/g, "").replace(/\[\[\s*Category:[^\]]*\]\]/gi, "").split("\n")) {
    const h = line.match(/^(={2,5})\s*(.*?)\s*\1\s*$/);
    if (h) out.push({ level: h[1].length, title: clean(h[2]), lines: [] });
    else out.at(-1)!.lines.push(line);
  }
  return out;
}

export const links = (line: string) => [...line.matchAll(/\[\[\s*cookbook:\s*([^|\]#]+)(?:#[^|\]]*)?(?:\|([^\]]*))?\]\]/gi)]
  .map((m) => ({ page: m[1].trim().replace(/_/g, " "), text: (m[2] ?? m[1]).trim() }));
