import { createRoot } from "react-dom/client";
import "@fontsource-variable/eb-garamond/wght.css";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "./style.css";
import { App } from "./App.tsx";
import { startLang } from "./i18n.ts";
startLang();
createRoot(document.getElementById("root")!).render(<App />);
