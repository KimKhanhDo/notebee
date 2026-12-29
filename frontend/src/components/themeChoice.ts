// What the two theme controls share: ThemeSwitch (wide screen) and ThemeButton (phone).
import { useSyncExternalStore } from "react";
import { getThemeChoice, subscribeTheme, type ThemeChoice } from "../lib/theme";
import type { IconName } from "./Icon";

export const THEME_LABEL: Record<ThemeChoice, string> = { light: "Light", dark: "Dark", device: "Same as device" };
export const THEME_ICON: Record<ThemeChoice, IconName> = { light: "sun", dark: "moon", device: "device" };

export function useThemeChoice() {
  return useSyncExternalStore(subscribeTheme, getThemeChoice, getThemeChoice);
}
