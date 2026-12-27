// Light or dark (screens.md, "Sidebar"): the learner's choice, kept on this device, and the theme it
// gives. The page shows a theme through `data-theme` on <html>; theme.css draws the dark one from it.
// index.html sets it once before the first paint with the same key and rule, so the page never
// flashes the wrong theme; keep the two in step.

export type ThemeChoice = "light" | "dark" | "device";
export type Theme = "light" | "dark";

export const THEME_KEY = "notebee-theme";
export const THEME_CHOICES: readonly ThemeChoice[] = ["light", "dark", "device"];
const DARK_QUERY = "(prefers-color-scheme: dark)";

// Anything but a known choice (nothing stored yet, an old value) means "Same as device".
export function parseChoice(stored: string | null | undefined): ThemeChoice {
  return THEME_CHOICES.includes(stored as ThemeChoice) ? (stored as ThemeChoice) : "device";
}

export function resolveTheme(chosen: ThemeChoice, darkDevice: boolean): Theme {
  if (chosen === "device") return darkDevice ? "dark" : "light";
  return chosen;
}

// The store behind every theme control: two controls on screen at once stay in step.
let choice: ThemeChoice = "device";
const listeners = new Set<() => void>();

function readStored(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null; // storage can be blocked (private browsing): the device decides
  }
}

function deviceIsDark() {
  return typeof window !== "undefined" && window.matchMedia?.(DARK_QUERY).matches === true;
}

function apply() {
  const theme = resolveTheme(choice, deviceIsDark());
  document.documentElement.dataset.theme = theme;
}

// Called once at start-up: reads the stored choice and follows the device while "Same as device".
export function startTheme() {
  choice = parseChoice(readStored());
  apply();
  window.matchMedia?.(DARK_QUERY).addEventListener?.("change", () => {
    if (choice === "device") apply();
  });
}

export function getThemeChoice(): ThemeChoice {
  return choice;
}

export function setThemeChoice(next: ThemeChoice) {
  choice = next;
  try {
    if (next === "device") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
  } catch {
    // not kept, but it still applies until the page is reloaded
  }
  apply();
  listeners.forEach((listener) => listener());
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
