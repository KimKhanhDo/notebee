// Light or dark (screens.md, "Sidebar") on a wide screen: a row of three icon buttons above Sign out.
// Real radio buttons, so arrow keys move between them.
import { useId } from "react";
import { setThemeChoice, THEME_CHOICES } from "../lib/theme";
import { Icon } from "./Icon";
import { THEME_ICON, THEME_LABEL, useThemeChoice } from "./themeChoice";

export function ThemeSwitch() {
  const choice = useThemeChoice();
  const name = useId();
  return (
    <fieldset className="m-0 flex w-full min-w-0 gap-[3px] rounded-sm border-0 bg-blue-tint p-[3px]">
      <legend className="visually-hidden">Theme</legend>
      {THEME_CHOICES.map((c) => (
        // The current one is paper on the pale blue row, like "Kind of questions".
        <label
          key={c}
          className="grid h-8 flex-1 cursor-pointer place-items-center rounded-[9px] text-blue-ink transition-[background-color,color] hover:text-ink has-checked:bg-paper has-checked:text-ink has-checked:shadow-paper has-focus-visible:shadow-(--focus) [&_svg]:size-5"
          title={THEME_LABEL[c]}
        >
          <input
            type="radio"
            name={name}
            value={c}
            checked={choice === c}
            onChange={() => setThemeChoice(c)}
            className="visually-hidden"
          />
          <Icon name={THEME_ICON[c]} />
          <span className="visually-hidden">{THEME_LABEL[c]}</span>
        </label>
      ))}
    </fieldset>
  );
}
