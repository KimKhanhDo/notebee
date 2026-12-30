export type ThemeChoice = "light" | "dark" | "device";
export type Theme = "light" | "dark";

// index.html repeats this key and `resolveTheme`'s rule: keep them in step.
export const THEME_KEY = "notebee-theme";
export const THEME_CHOICES: readonly ThemeChoice[] = ["light", "dark", "device"];
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function parseChoice(stored: string | null | undefined): ThemeChoice {
  return THEME_CHOICES.find((c) => c === stored) ?? "device";
}

export function resolveTheme(chosen: ThemeChoice, darkDevice: boolean): Theme {
  if (chosen === "device") return darkDevice ? "dark" : "light";
  return chosen;
}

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
  return typeof window !== "undefined" && (window.matchMedia?.(DARK_QUERY).matches ?? false); // jsdom has no matchMedia
}

function apply() {
  const theme = resolveTheme(choice, deviceIsDark());
  document.documentElement.dataset.theme = theme;
}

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
