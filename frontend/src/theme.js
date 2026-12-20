// Light/dark theme store. The choice is saved in localStorage ("oldleaf_theme"); without one,
// the operating system's preference decides. index.html applies it before first paint.
import { useSyncExternalStore } from "react";

const KEY = "oldleaf_theme";
const listeners = new Set();
const prefersLight = () => typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: light)").matches;

function stored() {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

let current = stored() ?? (prefersLight() ? "light" : "dark");
const apply = (theme) => { document.documentElement.dataset.theme = theme; };
apply(current);

function emit(theme) {
  current = theme;
  apply(theme);
  listeners.forEach((listener) => listener());
}

export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme); } catch { /* private mode: the choice lasts for this visit */ }
  emit(theme);
}

if (typeof matchMedia === "function") {
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
    if (!stored()) emit(event.matches ? "light" : "dark"); // only while the visitor hasn't chosen
  });
}

export function useTheme() {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    () => current,
  );
}
