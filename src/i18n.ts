// The words of the page in each language. Recipes themselves are in English: see translate.ts.
export type Lang = "en" | "pl";
export const LANGS: Lang[] = ["en", "pl"];

/** Polish has three forms: 1 danie, 2 dania, 5 dań. */
export const form = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);
type Shelf = "dinner" | "sweet" | "rest" | "all";

const en = {
  locale: "en-GB", and: " and ", quote: (s: string) => `“${s}”`,
  other: "Polski", // the name of the other language, written in that language
  opening: "Opening the book…", tryAgain: "Try again", reload: "Reload fridge",
  notLoaded: "The recipes did not load. Check your connection, then try again.",
  shelves: { dinner: "Dinner", sweet: "Something sweet", all: "Everything" },
  unreachable: "This dinner can’t be reached",
  emptyFridge: "The fridge answered, but there was nothing in it. Try:", writeOne: "Writing down one thing you have, such as eggs", milk: "Checking behind the milk",
  neverHeard: (w: string) => `This book has never heard of ${w}. Try:`, otherName: "Another name for the same thing", spelling: "Checking the spelling",
  tooLong: (w: string, s: Shelf) => `${w.charAt(0).toUpperCase() + w.slice(1)} took too long to become ${s === "sweet" ? "dessert" : "dinner"}. Try:`,
  addFood: "Adding some food", staples: "salt, pepper, oil and water are always counted as yours",
  adding: (w: string) => `Adding ${w}`,
  finds: (n: number, s: Shelf) => `finds ${n} ${{ dinner: ["dinner", "dinners"], sweet: ["sweet recipe", "sweet recipes"], rest: ["recipe", "recipes"], all: ["recipe", "recipes"] }[s][n === 1 ? 0 : 1]}`,
  everything: "Looking through everything", notOnly: (n: number) => `${n} ${n === 1 ? "recipe" : "recipes"}, not only dinner`,
  dealing: "Dealing the wild card", oneDish: "one dish invented by AI",
  fridge: "What’s in your fridge?", left: "Your fridge and the index", have: "What you have", remove: (w: string) => `Remove ${w}`,
  unknown: (w: string) => `Not in this book: ${w}.`, show: "Show", suggestions: "Suggestions", lookUp: "Look it up", more: "anything else?", example: "eggs, half a courgette, feta",
  tooLittle: (w: string) => `Nothing here with only ${w}. Add one more thing.`,
  count: (n: number, ready: number) => `${n} ${n === 1 ? "dish" : "dishes"}, ${ready || "none"} with nothing missing.`,
  wild: "Wild card", wildIntro: "One dish that is not in this book. An AI invented it, a program checked it, and nobody cooked it.", deal: "Deal the wild card",
  recipe: "Recipe", index: "Index of ingredients",
  try: ["eggs, half a courgette, feta", "chicken, rice, onion", "jajka, mleko, mąka, masło"], tryWord: "Try", or: " or ",
  intro: (n: string) => `${n} real recipes, searched by what you already have. Write a list or a whole sentence, in English or Polish.`,
  lastTime: "Last time you had", kept: "Kept only in this browser.", forget: "Forget it",
  unusual: "something unusual", nothingMissing: "nothing missing", missing: "missing", with: (w: string) => `, with ${w}`, moreWith: (n: number, w: string) => `${n} more with ${w}`,
  see: "see", always: "always counted as yours", noDish: "no dish here uses it",
  back: "← Back to the index", turning: "Turning the page…", recipeNotLoaded: "This recipe did not load. Check your connection and open it again.",
  all: "You have everything.", only: (w: string) => `You only need ${w}.`, need: (n: number) => `You need ${n} more things.`,
  serves: "Serves", time: "Time", ingredients: "Ingredients", steps: "Steps", notes: "Notes", versions: "Other versions", swap: (w: string) => `try your ${w}`,
  shuffling: "Shuffling…", cardsNotLoaded: "The cards did not load. Check your connection and open this page again.",
  blank: "The card was blank.", blankWhy: "The AI tried twice, and the check turned both dishes down. The last one had this wrong:",
  stopped: "The AI in your browser stopped before it finished.", again: "You can try again.",
  loading: (n: number) => `Chrome is downloading its AI model: ${n}%. It can take several minutes.`,
  inventing: "Inventing a dish and checking it. On a fast laptop this takes about 10 seconds, elsewhere longer.", stop: "Stop",
  invent: "Invent one for my fridge", another: "Invent another", download: "Download the AI and invent one", earlier: "Back to the earlier cards", next: "Another earlier card",
  usesChrome: "This uses the AI built into your Chrome. Your fridge does not leave this computer.",
  needsDownload: "Your Chrome can invent a dish for exactly your fridge, but it has to download an AI model of several GB first. It stays in Chrome, and your fridge does not leave this computer.",
  needsChrome: "A new dish for exactly your fridge needs desktop Chrome with its built-in AI. This browser does not have it.",
  noCard: "No earlier card uses your food", noCardTip: "Add one more thing to your fridge, and there may be one.",
  stamp: "Nobody cooked this", justNow: "Invented by AI just now, for your fridge.", dealt: (day: string, w: string) => `Invented by AI. Dealt earlier, on ${day}, for a fridge with ${w}.`,
  heat: "Cook it until it is safe",
  // Fixed text, never written by the model. Source: FDA, linked on the card. Celsius added here, rounded.
  safe: {
    poultry: "Poultry: 165°F (74°C) inside.", ground: "Ground meat and sausage: 160°F (71°C) inside.", meat: "Beef, pork, veal and lamb: 145°F (63°C) inside, then 3 minutes of rest. Ground: 160°F (71°C).",
    fish: "Fish: 145°F (63°C) inside, or until it is opaque and comes apart easily with a fork.", shrimp: "Shrimp, crab and lobster: until the flesh is pearly and opaque.", eggs: "Eggs: until the yolk and the white are firm.",
  },
  checked: "A program checked that every ingredient is used, that the amounts are like those in real recipes, and that raw meat, fish and eggs are cooked. It cannot check the taste.", closest: "The closest real recipe is",
};
export type Words = typeof en;

const pl: Words = {
  locale: "pl-PL", and: " i ", quote: (s) => `„${s}”`,
  other: "English",
  opening: "Otwieram książkę…", tryAgain: "Spróbuj ponownie", reload: "Odśwież lodówkę",
  notLoaded: "Przepisy się nie wczytały. Sprawdź połączenie i spróbuj ponownie.",
  shelves: { dinner: "Obiad", sweet: "Coś słodkiego", all: "Wszystko" },
  unreachable: "Ten obiad jest nieosiągalny",
  emptyFridge: "Lodówka odpowiedziała, ale nic w niej nie było. Spróbuj:", writeOne: "Wpisać jedną rzecz, którą masz, na przykład jajka", milk: "Zajrzeć za mleko",
  neverHeard: (w) => `Ta książka nie zna: ${w}. Spróbuj:`, otherName: "Wpisać inną nazwę tej samej rzeczy", spelling: "Sprawdzić pisownię",
  tooLong: (w, s) => `${s === "sweet" ? "Deser" : "Obiad"} zbyt długo nie powstaje z tego, co masz: ${w}. Spróbuj:`,
  addFood: "Dodać coś do jedzenia", staples: "sól, pieprz, olej i woda są zawsze wliczone",
  adding: (w) => `Dodać: ${w}`,
  finds: (n, s) => `znajdzie ${n} ${{ dinner: form(n, "obiad", "obiady", "obiadów"), sweet: form(n, "słodki przepis", "słodkie przepisy", "słodkich przepisów"), rest: form(n, "przepis", "przepisy", "przepisów"), all: form(n, "przepis", "przepisy", "przepisów") }[s]}`,
  everything: "Przejrzeć wszystko", notOnly: (n) => `${n} ${form(n, "przepis", "przepisy", "przepisów")}, nie tylko na obiad`,
  dealing: "Wyciągnąć dziką kartę", oneDish: "jedno danie wymyślone przez AI",
  fridge: "Co masz w lodówce?", left: "Twoja lodówka i indeks", have: "Co masz", remove: (w) => `Usuń: ${w}`,
  unknown: (w) => `Tego nie ma w książce: ${w}.`, show: "Pokaż", suggestions: "Podpowiedzi", lookUp: "Szukaj", more: "coś jeszcze?", example: "jajka, pół cukinii, feta",
  tooLittle: (w) => `Za mało na przepis: ${w}. Dodaj jeszcze jedną rzecz.`,
  count: (n, ready) => n === 1 ? (ready ? "1 danie i masz do niego wszystko." : "1 danie, ale czegoś do niego brakuje.") : `${n} ${form(n, "danie", "dania", "dań")}, ${ready ? `w tym ${ready}, do ${ready === 1 ? "którego" : "których"} masz wszystko` : "do każdego czegoś brakuje"}.`,
  wild: "Dzika karta", wildIntro: "Jedno danie, którego nie ma w tej książce. Wymyśliła je AI, sprawdził program, a nikt go nie ugotował.", deal: "Wyciągnij dziką kartę",
  recipe: "Przepis", index: "Indeks składników",
  try: ["jajka, pół cukinii, feta", "kurczak, ryż, cebula", "mleko, mąka, masło"], tryWord: "Spróbuj:", or: " albo ",
  intro: (n) => `${n} prawdziwych przepisów, wyszukiwanych według tego, co już masz. Wpisz listę albo całe zdanie, po polsku lub angielsku. Same przepisy są po angielsku.`,
  lastTime: "Ostatnio w lodówce:", kept: "Zapisane tylko w tej przeglądarce.", forget: "Zapomnij",
  unusual: "coś nietypowego", nothingMissing: "masz wszystko", missing: "brakuje", with: (w) => `, do tego ${w}`, moreWith: (n, w) => `Jeszcze ${n}: ${w}`,
  see: "zobacz:", always: "zawsze wliczone", noDish: "żadne danie tutaj tego nie używa",
  back: "← Wróć do indeksu", turning: "Przewracam stronę…", recipeNotLoaded: "Ten przepis się nie wczytał. Sprawdź połączenie i otwórz go ponownie.",
  all: "Masz wszystko.", only: (w) => `Brakuje tylko: ${w}.`, need: (n) => `Brakuje jeszcze ${n} rzeczy.`,
  serves: "Porcje", time: "Czas", ingredients: "Składniki", steps: "Kroki", notes: "Uwagi", versions: "Inne wersje", swap: (w) => `użyj tego, co masz: ${w}`,
  shuffling: "Tasuję…", cardsNotLoaded: "Karty się nie wczytały. Sprawdź połączenie i otwórz tę stronę ponownie.",
  blank: "Karta była pusta.", blankWhy: "AI próbowała dwa razy i sprawdzanie odrzuciło oba dania. W ostatnim było źle:",
  stopped: "AI w Twojej przeglądarce przerwała pracę przed końcem.", again: "Możesz spróbować ponownie.",
  loading: (n) => `Chrome pobiera swój model AI: ${n}%. To może potrwać kilka minut.`,
  inventing: "Wymyślam danie i je sprawdzam. Na szybkim laptopie trwa to około 10 sekund, gdzie indziej dłużej.", stop: "Przerwij",
  invent: "Wymyśl coś z mojej lodówki", another: "Wymyśl inne", download: "Pobierz AI i wymyśl danie", earlier: "Wróć do wcześniejszych kart", next: "Inna wcześniejsza karta",
  usesChrome: "Używa AI wbudowanej w Twojego Chrome’a. Zawartość lodówki nie opuszcza tego komputera. Nowe danie jest po angielsku.",
  needsDownload: "Twój Chrome może wymyślić danie dokładnie z Twojej lodówki, ale najpierw musi pobrać model AI, który zajmuje kilka GB. Model zostaje w Chromie, a zawartość lodówki nie opuszcza tego komputera. Nowe danie jest po angielsku.",
  needsChrome: "Nowe danie dokładnie z Twojej lodówki wymaga Chrome’a na komputerze z wbudowaną AI. Ta przeglądarka jej nie ma.",
  noCard: "Żadna wcześniejsza karta nie używa tego, co masz", noCardTip: "Dodaj do lodówki jeszcze jedną rzecz, a może się znajdzie.",
  stamp: "Nikt tego nie ugotował", justNow: "Wymyślone przez AI przed chwilą, z Twojej lodówki.", dealt: (day, w) => `Wymyślone przez AI. Karta z ${day}, dla lodówki, w której były: ${w}.`,
  heat: "Gotuj, aż będzie bezpieczne",
  safe: {
    poultry: "Drób: 74°C w środku.", ground: "Mięso mielone i kiełbasa: 71°C w środku.", meat: "Wołowina, wieprzowina, cielęcina i jagnięcina: 63°C w środku, potem 3 minuty odpoczynku. Mielone: 71°C.",
    fish: "Ryba: 63°C w środku albo do chwili, gdy przestanie być przezroczysta i łatwo rozdziela się widelcem.", shrimp: "Krewetki, krab i homar: aż mięso będzie perłowe i nieprzezroczyste.", eggs: "Jajka: aż żółtko i białko się zetną.",
  },
  checked: "Program sprawdził, że każdy składnik jest użyty, ilości są takie jak w prawdziwych przepisach, a surowe mięso, ryby i jajka są ugotowane lub usmażone. Smaku sprawdzić nie umie.", closest: "Najbliższy prawdziwy przepis to",
};

// ---- which language is on ----
const KEY = "dinner-not-found:language", WORDS = { en, pl };
export let lang: Lang = "en";
export let t: Words = en;
export function setLang(to: Lang) {
  lang = to; t = WORDS[to];
  if (typeof document !== "undefined") document.documentElement.lang = to;
}
export function keepLang(to: Lang) { setLang(to); try { localStorage.setItem(KEY, to); } catch { /* not remembered */ } }

/** The link first, then your last choice, then the language of the browser. */
export function firstLang(hash: string, kept: string | null, browser: readonly string[]): Lang {
  const known = (s?: string | null): s is Lang => LANGS.includes(s as Lang), wanted = new URLSearchParams(hash.replace(/^#/, "")).get("lang");
  return known(wanted) ? wanted : known(kept) ? kept : browser[0]?.toLowerCase().startsWith("pl") ? "pl" : "en";
}
export const startLang = () => { let kept = null; try { kept = localStorage.getItem(KEY); } catch { /* blocked */ } setLang(firstLang(location.hash, kept, navigator.languages ?? [])); };

// ---- what the check found wrong, for the blank card ----
// The check speaks English, because its words go back to the model. Anything not listed here stays in English.
const WRONG: [RegExp, (m: string[], name: (food: string) => string) => string][] = [
  [/^(.+) is not in the fridge\.$/, (m, n) => `Tego nie ma w lodówce: ${n(m[1])}.`],
  [/^(.+) is listed twice\.$/, (m, n) => `Podane dwa razy: ${n(m[1])}.`],
  [/^(.+) is listed but no step uses it\.$/, (m, n) => `Na liście, ale w żadnym kroku: ${n(m[1])}.`],
  [/^A step uses (.+), but it is not in the ingredients\.$/, (m, n) => `W krokach, ale nie na liście składników: ${n(m[1])}.`],
  [/^The title names (.+), which is not in the ingredients\.$/, (m) => `Tytuł wymienia coś, czego nie ma w składnikach: ${m[1]}.`],
  [/^The step "(.+)" names (.+), which is not in the ingredients\.$/, (m) => `Krok „${m[1]}” wymienia coś, czego nie ma w składnikach: ${m[2]}.`],
  [/^(.+) is prepared, but no later step adds it to the dish\.$/, (m, n) => `Przygotowane, ale nigdy niedodane do dania: ${n(m[1])}.`],
  [/^([\d.]+) ml of Water is too little for ([\d.]+) g of (.+)\.$/, (m, n) => `Za mało wody: ${m[1]} ml na ${m[2]} g (${n(m[3])}).`],
  [/^The amount of (.+) is missing\.$/, (m, n) => `Brak ilości: ${n(m[1])}.`],
  [/^([\d.]+ \S+) of (.+) is too much for 2 people\.$/, (m, n) => `Za dużo dla 2 osób: ${n(m[2])}, ${m[1]}.`],
  [/^([\d.]+ \S+) of (.+) is too little for 2 people\.$/, (m, n) => `Za mało dla 2 osób: ${n(m[2])}, ${m[1]}.`],
  [/^The step "(.+)" bakes without an oven temperature in °C\.$/, (m) => `Krok „${m[1]}” piecze, ale nie podaje temperatury piekarnika.`],
  [/^The step "(.+)" has an impossible oven temperature\.$/, (m) => `Krok „${m[1]}” podaje niemożliwą temperaturę piekarnika.`],
  [/^(.+) is cooked for only ([\d.]+) minutes\. It needs more\.$/, (m, n) => `Za krótko na ogniu, tylko ${m[2]} min: ${n(m[1])}.`],
  [/^(.+) is never cooked after it is added\.$/, (m, n) => `Zostaje surowe: ${n(m[1])}.`],
  [/^This is already a real recipe: (.+)\. Make a different dish\.$/, (m) => `To już jest prawdziwy przepis: ${m[1]}.`],
];
export function wrong(problem: string, name: (food: string) => string) {
  if (lang === "en") return problem;
  for (const [pattern, say] of WRONG) { const m = problem.match(pattern); if (m) return say(m, name); }
  return problem;
}
