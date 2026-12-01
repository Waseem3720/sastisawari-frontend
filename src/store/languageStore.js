import { useSyncExternalStore } from "react";
import translations from "../data/translations.js";

let current = "en";
const listeners = new Set();

const apply = (lang) => {
  document.documentElement.setAttribute("lang", lang);
};

apply(current);

export function setLanguage(lang) {
  if (lang !== "ur" && lang !== "en") return;
  current = lang;
  apply(lang);
  listeners.forEach((listener) => listener());
}

export function getLanguage() {
  return current;
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** t("Log out") -> Urdu select hone par "لاگ آؤٹ"; missing key par English hi. */
export function translate(text, lang = current) {
  return translations[lang]?.[text] ?? text;
}

export default function useLanguage() {
  const lang = useSyncExternalStore(subscribe, getLanguage, getLanguage);
  const t = (text) => translate(text, lang);
  return { lang, setLanguage, t };
}
