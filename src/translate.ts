// Translates one recipe with the translator built into Chrome (Translator API: desktop from version 138, Android from 161). It runs on the visitor's device.
import { useEffect, useRef, useState } from "react";
import { easy } from "./easy.ts";
import { faithful } from "./faithful.ts";
import { lang } from "./i18n.ts";

type Translator = { translate: (text: string) => Promise<string> };
type Pair = { sourceLanguage: string; targetLanguage: string };
type Api = { availability: (p: Pair) => Promise<string>; create: (p: Pair & { monitor: (m: EventTarget) => void }) => Promise<Translator> };
const api = () => (globalThis as { Translator?: Api }).Translator;
const pair = (): Pair => ({ sourceLanguage: "en", targetLanguage: lang });

/** Can this browser translate? Any error counts as "no", and so does no answer: some browsers have the API and stay silent. */
export async function canTranslate(from = api(), wait = 3000): Promise<boolean> {
  const ask = async () => (await from?.availability(pair())) ?? "";
  const a = await Promise.race([ask().catch(() => ""), new Promise<string>((r) => setTimeout(r, wait, ""))]);
  return a === "available" || a === "downloadable" || a === "downloading";
}
/** Gives up after a minute of silence. `alive` is called with a function that starts the minute again. */
export function patient<T>(work: (alive: () => void) => Promise<T>, wait = 60_000): Promise<T> {
  return new Promise((ok, no) => {
    let timer: ReturnType<typeof setTimeout>;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => no(new Error("no answer")), wait); };
    alive();
    (async () => work(alive))().then(ok, no).finally(() => clearTimeout(timer));
  });
}

let ready: Promise<Translator> | undefined;
let wanted = false; // after the first click the next recipes are translated at once
const done = new Map<string, string>(), rejected = new Set<string>();

export type State = { is: "off" } | { is: "working"; share: number } | { is: "on" } | { is: "failed" };
export function useTranslation(texts: string[]) {
  const [can, setCan] = useState<"asking" | "yes" | "no">("asking"), [state, setState] = useState<State>({ is: "off" });
  const key = texts.join("\n"), latest = useRef(key);
  useEffect(() => { latest.current = key; }, [key]);
  const run = async (here: () => boolean) => {
    wanted = true;
    setState({ is: "working", share: 1 });
    try {
      ready ??= patient((alive) => api()!.create({ ...pair(), monitor: (m) => m.addEventListener("downloadprogress", (e) => { alive(); if (here()) setState({ is: "working", share: (e as ProgressEvent).loaded }); }) }));
      const tr = await ready;
      for (const s of texts) {
        if (!here()) return;
        if (s && !done.has(s)) {
          const full = easy(s), polish = await patient(() => tr.translate(full));
          if (faithful(full, polish)) done.set(s, polish);
          else { done.set(s, s); rejected.add(s); }
        };
      }
      if (here()) setState({ is: "on" });
    } catch { ready = undefined; wanted = false; if (here()) setState({ is: "failed" }); }
  };
  useEffect(() => {
    if (lang === "en" || !key) return;
    let here = true;
    setState({ is: "off" });
    canTranslate().then((yes) => {
      if (!here) return;
      setCan(yes ? "yes" : "no");
      if (yes && wanted) run(() => here);
    });
    return () => { here = false; };
  }, [key]);
  const on = state.is === "on";
  const kept = on ? texts.filter((s) => rejected.has(s)).length : 0; // lines left in English
  return { can, state, on, kept, say: (s: string) => (on ? done.get(s) ?? s : s), start: () => run(() => latest.current === key), original: () => { wanted = false; setState({ is: "off" }); } };
}
