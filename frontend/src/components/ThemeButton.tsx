// Light or dark (screens.md, "Sidebar") on a phone: the bottom bar is full, so S5 has a round
// button beside the greeting that opens the choices in a card.
import { useEffect, useId, useRef, useState } from "react";
import { setThemeChoice, THEME_CHOICES, type ThemeChoice } from "../lib/theme";
import { Icon } from "./Icon";
import { OverlayCard } from "./OverlayCard";
import { THEME_ICON, THEME_LABEL, useThemeChoice } from "./themeChoice";

export function ThemeButton() {
  const choice = useThemeChoice();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const pressed = useRef<ThemeChoice>(undefined);
  const tapped = useRef<ThemeChoice>(undefined);
  const id = useId();

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    // A press anywhere forgets the last one, before a choice's own handler notes the new one.
    const forget = () => {
      pressed.current = undefined;
      tapped.current = undefined;
    };
    document.addEventListener("pointerdown", forget, true);
    return () => document.removeEventListener("pointerdown", forget, true);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="grid size-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-paper p-0 text-blue-ink shadow-paper md:hidden [&_svg]:size-[22px]"
        aria-label={`Theme: ${THEME_LABEL[choice]}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        ref={button}
      >
        <Icon name={THEME_ICON[choice]} />
      </button>
      {open && (
        <OverlayCard place="coverBar" role="dialog" title="Theme" onClose={close}>
          <fieldset className="m-0 border-0 p-0">
            <legend className="visually-hidden">Theme</legend>
            {THEME_CHOICES.map((c) => (
              <label
                key={c}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 font-semibold has-checked:bg-blue-tint has-checked:font-extrabold has-checked:text-blue-ink has-focus-visible:shadow-(--focus) [&_svg]:size-5"
                // A tap or click chooses and closes. It is handled here, not on the hidden radio, because
                // a tap on the label reaches the radio as a forwarded click that cannot be told apart
                // from the keyboard in every browser; arrow keys only move the choice (onChange).
                // The pointer chooses, and the click that follows it closes (on the radio below): closing on the pointer
                // alone let a phone's click land on whatever lay under the card.
                // Only a press that starts and ends on this choice counts, as a click would.
                // (Every press first forgets the last one: see the effect above.)
                onPointerDown={(e) => {
                  if (e.button === 0) pressed.current = c;
                }}
                onPointerUp={() => {
                  if (pressed.current !== c) return;
                  pressed.current = undefined;
                  setThemeChoice(c);
                  tapped.current = c;
                }}
              >
                <input
                  type="radio"
                  name={id}
                  value={c}
                  checked={choice === c}
                  onChange={() => setThemeChoice(c)}
                  // The label forwards the tap's click here; a click from the arrow keys finds no tap.
                  onClick={() => {
                    if (tapped.current !== c) return;
                    tapped.current = undefined;
                    close();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setThemeChoice(c);
                      close();
                    }
                  }}
                  className="visually-hidden"
                />
                <Icon name={THEME_ICON[c]} />
                {THEME_LABEL[c]}
                {choice === c && (
                  <span className="ml-auto flex">
                    <Icon name="check" />
                  </span>
                )}
              </label>
            ))}
          </fieldset>
        </OverlayCard>
      )}
    </>
  );
}
