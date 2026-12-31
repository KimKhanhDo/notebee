import type { ReactNode } from "react";

// The height grows from nothing: grid rows can be animated, "height: auto" cannot.
const OPEN = "grid-rows-[1fr] [transition:grid-template-rows_320ms_var(--ease),opacity_220ms_var(--ease)_80ms]";
const CLOSED = "grid-rows-[0fr] opacity-0 [transition:grid-template-rows_320ms_var(--ease),opacity_120ms_var(--ease)]";

export function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={`grid ${open ? OPEN : CLOSED}`} inert={!open}>
      {/* 4px to each side, so a focus ring is not cut off. */}
      <div className="-mx-1 min-h-0 overflow-hidden px-1">{children}</div>
    </div>
  );
}
