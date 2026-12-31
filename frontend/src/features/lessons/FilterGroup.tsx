import type { ReactNode, Ref } from "react";

// Drawn as a background: a border would run through the legend.
const GROUP =
  "flex-none not-first:mt-5.5 not-first:pt-4.5 low-window:not-first:mt-2.5 low-window:not-first:pt-2.5 not-first:[background:linear-gradient(var(--rule-soft),var(--rule-soft))_top/100%_1px_no-repeat]";
// Floating takes the legend out of the fieldset's border.
const LEGEND = "float-left mb-2 ml-3 w-full text-[0.9375rem] font-black text-ink";

interface Props {
  label: string;
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLFieldSetElement>;
}

export function FilterGroup({ label, children, className = "", ref }: Props) {
  return (
    <fieldset ref={ref} className={`${GROUP} ${className}`}>
      <legend className={LEGEND}>{label}</legend>
      {children}
    </fieldset>
  );
}
