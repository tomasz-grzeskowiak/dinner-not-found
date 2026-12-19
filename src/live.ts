// Deals a new card with the AI built into desktop Chrome (Prompt API, Gemini Nano). It runs on the visitor's computer: no server, and the fridge is not sent anywhere.
import { check, readCard, type Amounts, type Card } from "./card.ts";
import type { Book } from "./data.ts";
import { again, ask, SYSTEM } from "../trial/wild/prompt.ts"; // the exact words that went through the trial

type Session = { prompt: (text: string, o: { signal: AbortSignal }) => Promise<string>; destroy: () => void };
type Options = { expectedInputs: object[]; expectedOutputs: object[]; initialPrompts?: { role: string; content: string }[]; signal?: AbortSignal; monitor?: (m: EventTarget) => void };
type Model = { availability: (o: Options) => Promise<string>; create: (o: Options) => Promise<Session> };
const model = () => (globalThis as { LanguageModel?: Model }).LanguageModel;
const english = { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };

/** "ready", "download" if Chrome has to fetch the model first, or "none". */
export async function liveState(): Promise<"ready" | "download" | "none"> {
  try {
    const a = await model()?.availability(english);
    return a === "available" ? "ready" : a === "downloadable" || a === "downloading" ? "download" : "none";
  } catch { return "none"; }
}

const PATIENCE = 90_000; // per answer. The slowest one in the trials took 27 seconds, but other computers are slower.
export type Dealt = { card: Card } | { problems: string[] };

/** Two tries. The second one gets the mistakes that the check found in the first. */
export async function deal(fridge: string[], book: Book, amounts: Amounts, o: { signal: AbortSignal; onDownload?: (share: number) => void }, from = model()): Promise<Dealt> {
  const session = await from!.create({
    ...english, initialPrompts: [{ role: "system", content: SYSTEM }], signal: o.signal,
    monitor: (m) => m.addEventListener("downloadprogress", (e) => o.onDownload?.((e as ProgressEvent).loaded)),
  });
  o.onDownload?.(1);
  try {
    let problems: string[] = [];
    for (let n = 0; n < 2; n++) {
      const text = await session.prompt(n ? again(problems) : ask(fridge), { signal: AbortSignal.any([o.signal, AbortSignal.timeout(PATIENCE)]) });
      const card = readCard(text, fridge, book);
      problems = check(card, fridge, book, amounts);
      if (!problems.length) return { card };
    }
    return { problems };
  } finally { session.destroy(); }
}
