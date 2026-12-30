import { useEffect, useEffectEvent, type RefObject } from "react";

// Calls `onOutside` for a press or the focus outside `ref`, while `active`.
export function useOutside(ref: RefObject<Element | null>, active: boolean, onOutside: () => void) {
  const leave = useEffectEvent(onOutside);
  useEffect(() => {
    if (!active) return;
    const away = (e: Event) => {
      if (!(e.target instanceof Node && ref.current?.contains(e.target))) leave();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [ref, active]);
}
