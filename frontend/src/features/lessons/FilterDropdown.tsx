import { useEffect, useId, useRef, useState } from "react";
import { useOutside } from "../../components/useOutside";
import { FilterGroup } from "./FilterGroup";
import { FilterOptions, type FilterOptionsProps } from "./FilterOptions";

type Props = Omit<FilterOptionsProps, "onPress"> & { label: string };

// One line with the chosen option, opening the list under it.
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
    if (!open || !el) return;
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
    // "relative": the list opens over the column below it. The ref is here so that a press on the heading
    // does not count as outside.
    <FilterGroup ref={group} label={label} className="relative">
      <button
        ref={toggle}
        type="button"
        // No change on hover. Open: the same blue border as the search box.
        className="clear-both flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-rule bg-paper px-3 py-1.5 text-left [font-family:inherit] text-[length:inherit] leading-[inherit] font-semibold text-ink-soft transition-[border-color] aria-expanded:border-blue"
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
      {/* About 6 options show; more scroll inside the list. No display class: it would beat "hidden". */}
      <div
        ref={list}
        id={listId}
        className="absolute top-[calc(100%+6px)] right-0 left-0 z-20 max-h-[calc(6*2.4rem+16px)] [scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,var(--ink-soft)_35%,transparent)_transparent] overflow-y-auto overscroll-contain rounded-sm bg-paper p-2 shadow-[0_12px_32px_rgb(20_30_60/0.16),0_0_0_1px_var(--rule)]"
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
