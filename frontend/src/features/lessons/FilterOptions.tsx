export interface FilterOptionsProps {
  name: string;
  allLabel: string; // the "no filter" option
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  onPress?: () => void;
}

export function FilterOptions({ name, allLabel, options, value, onChange, onPress }: FilterOptionsProps) {
  const rows = [{ value: "", label: allLabel }, ...options];
  return rows.map((o) => (
    <label
      key={o.value}
      className="option-tick relative clear-both block cursor-pointer rounded-[10px] py-[7px] pr-3 pl-7.5 font-semibold text-ink-soft transition-[background-color] hover:bg-rule-soft has-checked:font-bold has-checked:text-ink has-focus-visible:[box-shadow:var(--focus)]"
    >
      <input
        className="pointer-events-none absolute opacity-0"
        type="radio"
        name={name}
        value={o.value}
        checked={o.value === value}
        onChange={() => onChange(o.value)}
        // "onPress" is for a press only: the arrow keys also click, with detail 0, and only move the choice.
        onClick={onPress ? (e) => e.detail > 0 && onPress() : undefined}
      />
      {o.label}
    </label>
  ));
}
