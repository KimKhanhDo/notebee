import { useId } from "react";

const SWITCH =
  "relative h-7 w-12 flex-none cursor-pointer appearance-none rounded-pill bg-rule transition-[background-color] duration-150 after:absolute after:top-0.75 after:left-0.75 after:size-5.5 after:rounded-full after:bg-paper after:shadow-[0_1px_3px_rgb(31_42_68/0.3)] after:transition-[translate] after:duration-200 checked:bg-blue checked:after:translate-x-5";

export function ShareSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-sm bg-blue-tint px-3.5 py-3">
      <span className="flex flex-col">
        <span className="font-extrabold" id={`${id}-name`}>
          Share by link
        </span>
        <span className="text-sm font-bold text-blue-ink" id={`${id}-state`}>
          {on ? "On: anyone with the link" : "Off"}
        </span>
      </span>
      <input
        className={SWITCH}
        type="checkbox"
        role="switch"
        checked={on}
        aria-checked={on}
        onChange={onToggle}
        aria-labelledby={`${id}-name`}
        aria-describedby={`${id}-state`}
      />
    </label>
  );
}
