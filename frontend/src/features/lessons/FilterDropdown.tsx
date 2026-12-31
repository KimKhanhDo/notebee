import { useEffect, useId, useRef, useState } from "react";
import { useOutside } from "../../components/useOutside";
import { FilterGroup } from "./FilterGroup";
import { FilterOptions, type FilterOptionsProps } from "./FilterOptions";

const LIST_GAP = 6; // px between the button and its list

type Props = Omit<FilterOptionsProps, "onPress"> & { label: string };

export function FilterDropdown({ name, label, allLabel, options, value, onChange }: Props) {
  const chosen = options.find((o) => o.value === value)?.label ?? allLabel;
  const listId = useId();
  const group = useRef<HTMLFieldSetElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) toggle.current?.focus();
  };

  useEffect(() => {
    const el = list.current;
    const button = toggle.current;
    if (!open || !el || !button) return;
    const { top, bottom } = button.getBoundingClientRect();
    const below = window.innerHeight - bottom;
    // Set before the focus, which would scroll the page to a list that hangs below the window.
    el.toggleAttribute("data-upwards", el.offsetHeight + LIST_GAP > below && top > below);
    const input = el.querySelector<HTMLInputElement>("input:checked") ?? el.querySelector("input");
    const option = input?.closest("label");
    if (option) el.scrollTop = option.offsetTop - (el.clientHeight - option.offsetHeight) / 2; // the list is its offset parent
    input?.focus();
  }, [open]);

  useOutside(group, open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  return (
    // The ref is on the group, so a press on the heading does not count as outside.
    <FilterGroup ref={group} label={label} className="relative">
      <button
        ref={toggle}
        type="button"
        // No change on hover.
        className="clear-both flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-rule bg-paper px-3 py-1.5 text-left font-semibold text-ink-soft transition-[border-color] aria-expanded:border-blue"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
      >
        <span className={value ? "truncate font-bold text-ink" : "truncate"}>{chosen}</span>
        <svg
          className={`size-3.5 flex-none fill-none stroke-current stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round] ${open ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div
        ref={list}
        id={listId}
        className="absolute top-[calc(100%+6px)] right-0 left-0 z-20 max-h-[calc(6*2.4rem+16px)] faint-scrollbar overflow-y-auto overscroll-contain rounded-sm bg-paper p-2 shadow-[0_12px_32px_rgb(20_30_60/0.16),0_0_0_1px_var(--rule)] data-upwards:top-auto data-upwards:bottom-[calc(100%+6px)]"
        hidden={!open}
      >
        <FilterOptions
          name={name}
          allLabel={allLabel}
          options={options}
          value={value}
          onChange={onChange}
          onPress={() => close(true)}
        />
      </div>
    </FilterGroup>
  );
}
