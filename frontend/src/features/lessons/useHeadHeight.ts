import { useEffect, type RefObject } from "react";

export function useHeadHeight(head: RefObject<HTMLElement | null>, section: RefObject<HTMLElement | null>) {
  // The filter column stays put under the sticky head while the list scrolls: it needs the head's
  // height, which changes with the window and the font size.
  useEffect(() => {
    const el = head.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => section.current?.style.setProperty("--head-h", `${el.offsetHeight}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, [head, section]);
}
