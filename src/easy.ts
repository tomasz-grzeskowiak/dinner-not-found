// Kitchen words that Chrome's translator gets wrong, said in another way before the translation.
// "Refrigerate" once came back as "freeze", and shortening as "making shorter".
import { spellOut } from "./faithful.ts";

const SAY: [RegExp, string][] = [
  [/\brefrigerate(?= (or|overnight|for|until|to|at|in|before|again|and|while|about|\d))|\brefrigerate(?=[.,;]|$)/gi, "keep in the refrigerator"],
  [/\brefrigerate (it|them|the [a-z]+(?: [a-z]+)?)\b/gi, "keep $1 in the refrigerator"],
  [/\bbe refrigerated\b/gi, "be kept in the refrigerator"], [/\bheavy (whipping )?cream\b/gi, "whipping cream"],
  [/\btoss\b/gi, "mix"], [/\b(beat|whisk) in\b/gi, "mix in"], [/\bbroiler(\/fryer)? chicken(s?)\b/gi, "chicken$2"],
  [/\b(crushed )?red pepper flakes\b/gi, "chili flakes"], [/\bcrushed red peppers?\b/gi, "chili flakes"], [/\b(ground )?red pepper(?= to taste)/gi, "chili"], [/\bred pepper powder\b/gi, "chili powder"], [/\b(red|green|yellow|orange) pepper(s?)\b(?! (sauce|paste|corn|powder))/gi, "$1 bell pepper$2"],
  [/\b(stalks?|ribs?|cloves?) (celery|garlic)\b/gi, "$1 of $2"], [/\bcorn starch\b/gi, "cornstarch"], [/\bcorn flour\b/gi, "maize flour"],
  [/ \(cilantro\)/gi, ""], [/\bsalt pork\b/gi, "salted pork fat"], [/^salt (the [a-z]+)\b/gi, "Sprinkle $1 with salt"], [/\bsalt lightly\b/gi, "add a little salt"],
  [/\bskin the\b/gi, "peel the"], [/^brown (?=(the|onions?|meat|beef|chicken|pork|ground|sausage|lamb|both|in|on)\b)/gi, "Lightly fry "],
  [/\b(vegetable )?shortening\b/gi, "vegetable fat"],
  [/\b(un)?bleached all-purpose flour\b|\b(all-purpose|plain) flour\b/gi, "wheat flour"],
  [/\bfor dusting\b/gi, "for sprinkling"], [/\bhalf[- ]and[- ]half\b(?= cream)?/gi, "light cream"],
  [/\bblackstrap molasses\b/gi, "dark molasses"], [/\bkosher salt\b/gi, "coarse salt"],
  [/\b(a|\d) dash\b/gi, "$1 pinch"], [/^dash(es)? of\b/gi, "Pinch of"], [/\bdash(es)? of\b/gi, "pinch of"],
  [/\bscallions\b/gi, "spring onions"], [/\bscallion\b/gi, "spring onion"],
  [/\bdutch oven\b/gi, "heavy pot"], [/\b(crock ?pot|slow[- ]cooker)\b/gi, "slow cooker"],
  [/\bunder (a|the) (pre-?heated |hot )?broiler\b/gi, "under the hot grill"], [/\bbroiler\b/gi, "grill"], [/\bbroil(ed)?\b/gi, "grill$1"],
  [/\bfold in\b/gi, "gently stir in"], [/\bfold (the [a-z ]{3,30}?) into\b/gi, "gently stir $1 into"],
  [/\bdeglaze (the |your )?(pan|pot|skillet|wok)\b/gi, "loosen the browned bits in the $2"], [/\bto deglaze\b/gi, "to loosen the browned bits"],
  [/\bde-?seeded\b|\bseeded(?= and\b|,|\)|$)/gi, "with the seeds removed"], [/\b(de-?)?seed (the|your)\b/gi, "remove the seeds from $2"],
  [/^core\b(?=,| and| the)/gi, "Remove the core"], [/\bdredge\b/gi, "coat"], [/\bcoat (\w+(?: \w+)?) (?:in|with)\b/gi, "cover $1 with"], [/\bto coat\b/gi, "until covered"],
  [/\b(just )?until just\b|\bjust until\b/gi, "until"], [/\b(is|are) just (?=cooked|tender|set|done|combined|golden|soft)/gi, "$1 "],
  [/\bmash(?= (the|up|it|them|with|and|well|until|to)\b)/gi, "crush"], [/\breserve (the|a|some|one|half)\b/gi, "keep $1"],
  [/\b(cooling|wire|wire cooling) rack\b/gi, "cooling rack"], [/\b(cake|loaf|muffin|cupcake|tart|pie|springform|bundt|tube) pan(s?)\b/gi, "$1 tin$2"],
  [/(\d) cans?\b(?! (be|get|also|have|use))/gi, "$1 tin"], [/\b(?<!summer |yellow |crookneck )squash\b/gi, "pumpkin"],
  [/\bconfectioner'?s'? sugar\b|\bicing sugar\b/gi, "powdered sugar"], [/\bsmelts?\b(?! (like|good))/gi, "small fish"],
];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The text that the translator gets: units in full, and easier words. Numbers never change here. */
export const easy = (text: string) => {
  let s = spellOut(text);
  for (const [from, to] of SAY) s = s.replace(from, (m, ...rest) => {
    const said = to.replace(/\$(\d)/g, (_, n) => rest[+n - 1] ?? "");
    return /^\p{Lu}/u.test(m) ? cap(said) : said;
  });
  return s.replace(/\b(?!1 )(\d+) tin\b(?=s? (?!of))/g, "$1 tins");
};
