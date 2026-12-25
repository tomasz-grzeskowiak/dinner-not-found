// The translator in the browser sometimes changes an amount: "2 tsp salt" came back as two tablespoons.
// So the text is written out before the translation, and a line whose numbers or units did not survive stays in English.

const FRACTION: Record<string, string> = { "⅓": "1/3", "⅔": "2/3", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅕": "1/5", "⅙": "1/6", "¾": "3/4" };

/** Short forms that the translator mixes up, in full. */
export const spellOut = (s: string) => s
  .replace(/(\d)?([⅓⅔⅛⅜⅝⅞⅕⅙¾])/g, (_, whole: string | undefined, f: string) => (whole ? whole + " " : "") + FRACTION[f])
  .replace(/\btsps?\b\.?/gi, "teaspoons").replace(/\b(tbsps?|tbs|tblsp)\b\.?/gi, "tablespoons")
  .replace(/\b(tea|table) spoon/gi, "$1spoon").replace(/\b(a|1) dash of\b/gi, "$1 pinch of")
  .replace(/(?<![\d ] ?)(1|½|¼|[135]\/\d) (tea|table)spoons\b/g, "$1 $2spoon")
  .replace(/(\d) ?fl\.? ?oz\b\.?/gi, "$1 fluid ounces").replace(/(\d) ?oz\b\.?/gi, "$1 ounces").replace(/(\d) ?lbs?\b\.?/gi, "$1 pounds");

const VALUE: Record<string, string> = { "½": "1/2", "¼": "1/4" };
/** 1,000 and 1000 are the same, and so are 2.5 and 2,5. */
const numbers = (s: string) => (s.replace(/[½¼]/g, (f) => ` ${VALUE[f]} `).replace(/(\d)[,\u00a0\u202f ](?=\d{3}\b)/g, "$1").match(/\d+(?:[.,/]\d+)*/g) ?? []).map((n) => n.replace(",", "."));

const UNITS: [RegExp, RegExp][] = [
  [/\bteaspoons?\b/gi, /łyżecz/gi], [/\btablespoons?\b/gi, /łyż(?!ecz|w)/gi], [/\bcups?\b/gi, /szklan|filiżan|kub(ek|k)/gi],
  [/\bounces?\b/gi, /\bunc/gi], [/\bpounds?\b/gi, /\bfunt/gi], [/\binch(es)?\b/gi, /(?<!\p{L})cal(?!\p{L})|(?<!\p{L})cal(e|i|a|ow)/giu],
  [/\d ?(ml|millilitres?|milliliters?)\b/gi, /\d ?ml|milil/gi], [/\d ?(kg|kilograms?)\b/gi, /\d ?kg|kilogr/gi], [/\d ?(g|grams?)\b/gi, /\d ?g(?!\p{L})|(?<!lo)gram/giu],
  [/\bminutes?\b/gi, /\bmin/gi], [/\bhours?\b/gi, /godz/gi], [/\bseconds\b/gi, /sekund/gi],
  [/° ?F\b|\bfahrenheit\b/gi, /° ?F|stopni F|fahrenheit/gi], [/° ?C\b|\bcelsius\b/gi, /° ?C|stopni C|celsjusz/gi],
];

/** True if every number of the English line is still there, and every kind of unit too. */
export function faithful(english: string, polish: string) {
  const left = numbers(polish);
  for (const n of numbers(english)) { const i = left.indexOf(n); if (i < 0) return false; left.splice(i, 1); }
  // A unit may not disappear. A new one is wrong for spoons only: "a wooden spoon" is a spoon in Polish, but "1 pinch" is not.
  return UNITS.every(([en, pl]) => (english.match(en) ? !!polish.match(pl) : !/łyż/.test(pl.source) || !polish.match(pl) || /spoon|ladle/i.test(english.replace(/(tea|table)spoons?/gi, ""))));
}
