// S3 "Jump to": whether the slim bar shows, which part it lights, and the jump itself.
import { useEffect, useRef, useState, type RefObject } from "react";
import { activePart } from "./jump";
import type { Part } from "./JumpNav";

// Scrolls to a part's heading and moves the focus there, so the keyboard carries on from it.
function jumpTo(id: string) {
  const heading = document.getElementById(id);
  if (!heading) return;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  heading.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
}

// A part whose top passes this line is the part on screen: under the slim bar, or about a third
// down a tall window, so a part filling most of the screen counts as on screen.
const line = () => Math.max(100, window.innerHeight * 0.3);

// Whether the card's row has scrolled out of sight, and which part is on screen. Read on each
// scroll (at most once a frame); `jump` scrolls to a part and remembers it, so it stays lit
// while its top is on screen.
export function useJumpState(rowRef: RefObject<HTMLElement | null>, parts: Part[]) {
  const [shown, setShown] = useState(false);
  const [active, setActive] = useState<string>();
  const jumped = useRef<string>(undefined);
  const ids = parts.map((p) => p.id).join(" ");

  useEffect(() => {
    if (!ids) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const row = rowRef.current;
      setShown(!!row && row.getBoundingClientRect().bottom < 0);
      const positions = ids.split(" ").flatMap((id) => {
        const section = document.getElementById(id)?.closest("section");
        return section ? [{ id, top: section.getBoundingClientRect().top }] : [];
      });
      const page = document.documentElement;
      const atBottom = window.scrollY + window.innerHeight >= page.scrollHeight - 2;
      setActive(activePart(positions, line(), atBottom, jumped.current));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids, rowRef]);

  const jump = (id: string) => {
    jumped.current = id;
    jumpTo(id);
  };

  return { shown, active, jump };
}
