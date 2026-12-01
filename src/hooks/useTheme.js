import { useSyncExternalStore } from "react";

/** Theme in-memory hai (page reload par default light). Backend/user preference ke liye API lagegi. */
let current = "light";
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

/** Render se pehle chalana hai taake page load par flash na ho */
export function initTheme() {
  document.documentElement.setAttribute("data-theme", current);
  return current;
}

/** Ek shared theme state — har useTheme() caller same value dekhta hai (BUG-27). */
export function setTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  current = next;
  applyTheme(next);
  emit();
}

export function toggleTheme() {
  setTheme(current === "dark" ? "light" : "dark");
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => current, () => current);
  return { theme, toggleTheme };
}
