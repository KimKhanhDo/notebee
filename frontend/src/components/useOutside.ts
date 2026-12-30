import { useEffect, useEffectEvent, type RefObject } from "react";

export function useOutside(ref: RefObject<Element | null>, active: boolean, onOutside: () => void) {
  const leave = useEffectEvent(onOutside);
  useEffect(() => {
    if (!active) return;
    const away = (e: Event) => {
      if (!(e.target instanceof Node && ref.current?.contains(e.target))) leave();
    };
    // Focus on an element around the ref, such as <main>, is not leaving: a press on plain text,
    // or coming back to the tab, puts it there.
    const focus = (e: Event) => {
      if (!(e.target instanceof Node && e.target.contains(ref.current))) away(e);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", focus);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", focus);
    };
  }, [ref, active]);
}
