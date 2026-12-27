// S3 "Jump to" (screens.md, S3 "Layout"): a row of buttons at the bottom of the lesson card, and a
// slim bar that stays at the top once the card has scrolled away. The bar fills the part on screen
// blue and, for audio, starts with a small play / pause button and the time.
import { useEffect, useRef, useState, type RefObject } from "react";
import { formatTime } from "./audio";
import { activePart } from "./jump";
import { PlayButton, type AudioControl } from "./AudioPlayer";

export interface Part {
  id: string; // the id of the part's heading
  label: string;
}

// Scrolls to a part's heading and moves the focus there, so the keyboard carries on from it.
export function jumpTo(id: string) {
  const heading = document.getElementById(id);
  if (!heading) return;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  heading.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
}

interface LinksProps {
  parts: Part[];
  active?: string;
  onJump: (id: string) => void;
}

function PartLinks({ parts, active, onJump }: LinksProps) {
  return parts.map((p) => (
    <a
      key={p.id}
      href={`#${p.id}`}
      className="jump__link"
      aria-current={p.id === active ? "location" : undefined}
      onClick={(e) => {
        e.preventDefault();
        onJump(p.id);
      }}
    >
      {p.label}
    </a>
  ));
}

interface RowProps {
  parts: Part[];
  rowRef: RefObject<HTMLElement | null>;
  onJump: (id: string) => void;
}

export function JumpRow({ parts, rowRef, onJump }: RowProps) {
  return (
    <nav className="jump-row" aria-label="Jump to" ref={rowRef}>
      <span className="jump-row__label" aria-hidden="true">
        Jump to
      </span>
      <PartLinks parts={parts} onJump={onJump} />
    </nav>
  );
}

interface BarProps {
  parts: Part[];
  shown: boolean;
  active?: string;
  audio?: AudioControl; // only for an audio lesson
  onJump: (id: string) => void;
}

// Hidden (and out of the keyboard's way) while the card's own row is on screen.
export function JumpBar({ parts, shown, active, audio, onJump }: BarProps) {
  return (
    <div className="jump-bar-slot">
      <nav
        className={shown ? "jump-bar jump-bar--shown" : "jump-bar"}
        aria-label="Jump to, while scrolling"
        aria-hidden={!shown}
        inert={!shown}
      >
        {audio && !audio.failed && (
          <>
            <PlayButton audio={audio} title="audio, from the bar" small />
            <span className="jump-bar__time">
              {formatTime(audio.time)} / {formatTime(audio.duration)}
            </span>
            <span className="jump-bar__line" aria-hidden="true" />
          </>
        )}
        <PartLinks parts={parts} active={active} onJump={onJump} />
      </nav>
    </div>
  );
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
