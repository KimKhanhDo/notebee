import { useEffect, useState, type RefObject } from "react";

interface Props {
  panel: RefObject<HTMLElement | null>;
  answered: number;
  total: number;
}

export function SlimBar({ panel, answered, total }: Props) {
  const [panelGone, setPanelGone] = useState(false);
  useEffect(() => {
    const el = panel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([e]) => setPanelGone(!e.isIntersecting && e.boundingClientRect.top < 0));
    watch.observe(el);
    return () => watch.disconnect();
  }, [panel]);

  return (
    <div
      className={`fixed inset-x-0 top-0 z-5 flex items-center gap-3 bg-[color-mix(in_srgb,var(--ground)_94%,transparent)] px-4.5 pt-[calc(10px+env(safe-area-inset-top))] pb-2.5 backdrop-blur-[6px] transition-[transform] duration-250 [border-bottom:1px_solid_var(--rule)] min-[60rem]:hidden ${panelGone ? "[transform:none]" : "[transform:translateY(-110%)]"}`}
      aria-hidden="true"
    >
      <b className="text-[0.85rem] font-black whitespace-nowrap tabular-nums">
        {answered} of {total}
      </b>
      <progress className="block h-2 w-full flex-1 progress-bar" value={answered} max={total} tabIndex={-1} />
    </div>
  );
}
