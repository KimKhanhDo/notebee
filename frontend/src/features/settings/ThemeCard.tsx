import { useId } from "react";
import { Icon } from "../../components/Icon";
import { setThemeChoice, THEME_CHOICES } from "../../lib/theme";
import { SettingsCard } from "./SettingsCard";
import { THEME_ICON, THEME_LABEL, useThemeChoice } from "./themeChoice";

export function ThemeCard() {
  const choice = useThemeChoice();
  const name = useId();
  return (
    <SettingsCard title="Theme">
      <fieldset className="flex flex-wrap gap-2.5">
        <legend className="sr-only">Theme</legend>
        {THEME_CHOICES.map((c) => (
          <label
            key={c}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-rule px-4 font-bold has-checked:border-blue has-checked:bg-blue-tint has-checked:text-blue-ink has-focus-visible:shadow-(--focus) max-md:basis-full [&_svg]:size-5"
          >
            <input
              type="radio"
              name={name}
              value={c}
              checked={choice === c}
              onChange={() => setThemeChoice(c)}
              className="sr-only"
            />
            <Icon name={THEME_ICON[c]} />
            {THEME_LABEL[c]}
          </label>
        ))}
      </fieldset>
    </SettingsCard>
  );
}
