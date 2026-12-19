// Translates one recipe with the translator built into Chrome (Translator API: desktop from version 138, Android from 161). It runs on the visitor's device.
import { useEffect, useState } from "react";
import { lang } from "./i18n.ts";

type Translator = { translate: (text: string) => Promise<string> };
type Pair = { sourceLanguage: string; targetLanguage: string };
type Api = { availability: (p: Pair) => Promise<string>; create: (p: Pair & { monitor: (m: EventTarget) => void }) => Promise<Translator> };
const api = () => (globalThis as { Translator?: Api }).Translator;
const pair = (): Pair => ({ sourceLanguage: "en", targetLanguage: lang });

let ready: Promise<Translator> | undefined;
let wanted = false; // after the first click the next recipes are translated at once
const done = new Map<string, string>();

export type State = { is: "off" } | { is: "working"; share: number } | { is: "on" } | { is: "failed" };
export function useTranslation(texts: string[]) {
  const [can, setCan] = useState<"asking" | "yes" | "no">("asking"), [state, setState] = useState<State>({ is: "off" });
  const key = texts.join("\n");
  const run = async (here: () => boolean) => {
    wanted = true;
    setState({ is: "working", share: 1 });
    try {
      ready ??= api()!.create({ ...pair(), monitor: (m) => m.addEventListener("downloadprogress", (e) => here() && setState({ is: "working", share: (e as ProgressEvent).loaded })) });
      const tr = await ready;
      for (const s of texts) {
        if (!here()) return;
        if (s && !done.has(s)) done.set(s, await tr.translate(s));
      }
      if (here()) setState({ is: "on" });
    } catch { ready = undefined; if (here()) setState({ is: "failed" }); }
  };
  useEffect(() => {
    if (lang === "en" || !key) return;
    let here = true;
    setState({ is: "off" });
    // Some browsers have the API and never answer, so three seconds is enough.
    Promise.race([Promise.resolve(api()?.availability(pair())).catch(() => ""), new Promise<string>((r) => setTimeout(r, 3000, ""))]).then((a) => {
      if (!here) return;
      const yes = a === "available" || a === "downloadable" || a === "downloading";
      setCan(yes ? "yes" : "no");
      if (yes && wanted) run(() => here);
    });
    return () => { here = false; };
  }, [key]);
  const on = state.is === "on";
  return { can, state, on, say: (s: string) => (on ? done.get(s) ?? s : s), start: () => run(() => true), original: () => { wanted = false; setState({ is: "off" }); } };
}
