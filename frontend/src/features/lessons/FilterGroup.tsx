// One filter of the S1 column: a radio group, or a drop-down list of radios.
import { useEffect, useId, useRef, useState } from "react";
import "./lessons.css";

// A line between groups, drawn as a background: a border would run through the legend.
const GROUP =
  "m-0 flex-none border-0 p-0 not-first:mt-5.5 not-first:pt-4.5 not-first:[background:linear-gradient(var(--rule-soft),var(--rule-soft))_top/100%_1px_no-repeat]";
// Floated, which takes the legend out of the fieldset's border, so it sits in the group like a heading.
const LEGEND = "float-left mb-2 ml-3 w-full p-0 text-[0.9375rem] font-black text-ink";

interface FilterGroupProps {
  name: string;
  label: string;
  allLabel: string; // the "no filter" option
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  dropdown?: boolean; // one line with the chosen option, opening the list under it
}

export function FilterGroup({ name, label, allLabel, options, value, onChange, dropdown = false }: FilterGroupProps) {
  const rows = [{ value: "", label: allLabel }, ...options];
  const chosen = rows.find((o) => o.value === value) ?? rows[0];
  const listId = useId();
  const group = useRef<HTMLFieldSetElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) toggle.current?.focus();
  };

  // Open: the chosen option is scrolled into the list's view and takes the focus.
  useEffect(() => {
    const el = list.current;
    if (!open || !el) return;
    const input = el.querySelector<HTMLInputElement>("input:checked") ?? el.querySelector("input");
    const option = input?.closest("label");
    if (option) el.scrollTop = option.offsetTop - (el.clientHeight - option.offsetHeight) / 2; // the list is its offset parent
    input?.focus();
  }, [open]);

  // While open: a press or the focus outside the group closes the list; Escape or Enter closes
  // it and returns to the toggle.
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!(e.target instanceof Node && group.current?.contains(e.target))) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if ((e.key === "Escape" || e.key === "Enter") && e.target instanceof Node && group.current?.contains(e.target)) {
        e.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const radios = rows.map((o) => (
    // "lesson-filters__option" draws the tick on the chosen one (lessons.css).
    <label
      key={o.value}
      className="lesson-filters__option relative clear-both block cursor-pointer rounded-[10px] py-[7px] pr-3 pl-7.5 font-semibold text-ink-soft transition-[background-color] hover:bg-rule-soft has-checked:font-bold has-checked:text-ink has-focus-visible:[box-shadow:var(--focus)]"
    >
      <input
        className="pointer-events-none absolute opacity-0"
        type="radio"
        name={name}
        value={o.value}
        checked={o.value === value}
        onChange={() => onChange(o.value)}
        // A press chooses and closes; the arrow keys (detail 0) move the choice and keep it open.
        onClick={dropdown ? (e) => e.detail > 0 && close(true) : undefined}
      />
      {o.label}
    </label>
  ));

  if (!dropdown) {
    return (
      <fieldset className={GROUP}>
        <legend className={LEGEND}>{label}</legend>
        {radios}
      </fieldset>
    );
  }

  return (
    // The list opens over the column below it.
    <fieldset ref={group} className={`${GROUP} relative`}>
      <legend className={LEGEND}>{label}</legend>
      <button
        ref={toggle}
        type="button"
        // No change on hover. Open: the same blue border as the search box.
        className="clear-both flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-rule bg-paper px-3 py-1.5 text-left [font-family:inherit] text-[length:inherit] leading-[inherit] font-semibold text-ink-soft transition-[border-color] aria-expanded:border-blue"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
      >
        <span className={value ? "truncate font-bold text-ink" : "truncate"}>{chosen.label}</span>
        <svg
          className={`size-3.5 flex-none fill-none stroke-current stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round] ${open ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {/* About 6 options show; more scroll inside the list. No display class: it would beat "hidden". */}
      <div
        ref={list}
        id={listId}
        className="absolute top-[calc(100%+6px)] right-0 left-0 z-20 max-h-[calc(6*2.4rem+16px)] [scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,var(--ink-soft)_35%,transparent)_transparent] overflow-y-auto overscroll-contain rounded-sm bg-paper p-2 shadow-[0_12px_32px_rgb(20_30_60/0.16),0_0_0_1px_var(--rule)]"
        hidden={!open}
      >
        {radios}
      </div>
    </fieldset>
  );
}
