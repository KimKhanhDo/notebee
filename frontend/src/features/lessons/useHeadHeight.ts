import { useEffect, type RefObject } from "react";

export function useHeadHeight(head: RefObject<HTMLElement | null>, section: RefObject<HTMLElement | null>) {
  // The filter column sticks under the head, so it needs the head's height.
  useEffect(() => {
    const el = head.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => section.current?.style.setProperty("--head-h", `${el.offsetHeight}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, [head, section]);
}
