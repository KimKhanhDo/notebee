// Light or dark (screens.md, "Sidebar"): three small buttons above Sign out on a wide screen, and on a
// phone a round button beside the S5 greeting that opens a card above the bottom bar.
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { getThemeChoice, setThemeChoice, subscribeTheme, THEME_CHOICES, type ThemeChoice } from "../lib/theme";
import { Icon, type IconName } from "./Icon";
import "./theme-choice.css";

const LABEL: Record<ThemeChoice, string> = { light: "Light", dark: "Dark", device: "Same as device" };
const ICON: Record<ThemeChoice, IconName> = { light: "sun", dark: "moon", device: "device" };

function useThemeChoice() {
  return useSyncExternalStore(subscribeTheme, getThemeChoice, getThemeChoice);
}

// Wide screen: a row of three icon buttons. Real radio buttons, so arrow keys move between them.
export function ThemeSwitch() {
  const choice = useThemeChoice();
  const name = useId();
  return (
    <fieldset className="theme-switch">
      <legend className="visually-hidden">Theme</legend>
      {THEME_CHOICES.map((c) => (
        <label key={c} className="theme-switch__option" title={LABEL[c]}>
          <input
            type="radio"
            name={name}
            value={c}
            checked={choice === c}
            onChange={() => setThemeChoice(c)}
            className="visually-hidden"
          />
          <Icon name={ICON[c]} />
          <span className="visually-hidden">{LABEL[c]}</span>
        </label>
      ))}
    </fieldset>
  );
}

// Phone: the bottom bar is full, so S5 has a round button that opens the choices in a card.
export function ThemeButton() {
  const choice = useThemeChoice();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const pressed = useRef<ThemeChoice>(undefined);
  const tapped = useRef<ThemeChoice>(undefined);
  const id = useId();

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  // The card opens on the current choice, and Escape closes it.
  useEffect(() => {
    if (!open) return;
    card.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    // A press anywhere forgets the last one, before a choice's own handler notes the new one.
    const forget = () => {
      pressed.current = undefined;
      tapped.current = undefined;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", forget, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", forget, true);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="theme-button"
        aria-label={`Theme: ${LABEL[choice]}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        ref={button}
      >
        <Icon name={ICON[choice]} />
      </button>
      {open && (
        <>
          {/* Over the bottom bar too, so "Sign out?" cannot open on top of this card. */}
          <div className="bar-scrim theme-scrim" aria-hidden="true" onClick={close} />
          <div className="bar-card theme-card" role="dialog" aria-labelledby={`${id}-title`} ref={card}>
            <h2 id={`${id}-title`}>Theme</h2>
            <fieldset>
              <legend className="visually-hidden">Theme</legend>
              {THEME_CHOICES.map((c) => (
                <label
                  key={c}
                  className="theme-card__option"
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
                  <Icon name={ICON[c]} />
                  {LABEL[c]}
                  {choice === c && (
                    <span className="theme-card__tick">
                      <Icon name="check" />
                    </span>
                  )}
                </label>
              ))}
            </fieldset>
          </div>
        </>
      )}
    </>
  );
}
