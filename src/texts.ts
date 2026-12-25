// Every piece of text in a recipe, always in the same order, so that a translation can be a plain list.
import type { Recipe } from "./data.ts";
export type { Recipe };

/** "Prep: 10 minutes Cooking: 20 minutes" already says what it is. */
export const timeLine = (s: string) => (/:/.test(s) ? s.replace(/(\S) (?=[A-Z][a-z]+(?: [a-z]+)?:)/g, "$1 · ") : s);
/** The translator gets a difficult text again in these parts. */
export const sentences = (s: string) => s.split(/(?<=[.!?][)"”]?) +(?=[A-Z("“])/);
export const textsOf = (r: Recipe): string[] => [r.title, r.sub, r.intro, r.serves, timeLine(r.time ?? ""), ...r.lines.flatMap((l) => [l.group ?? "", l.text]), ...r.steps.flatMap((s) => [s.title, ...s.list]), ...r.notes];
