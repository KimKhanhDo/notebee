// S3 "Jump to" (screens.md, S3 "Layout"): a row of buttons at the bottom of the lesson card, and a
// slim bar that stays at the top once the card has scrolled away. The bar fills the part on screen
// blue and, for audio, starts with a small play / pause button and the time.
import type { RefObject } from "react";
import { formatTime } from "./audio";
import { PlayButton } from "./PlayButton";
import type { AudioControl } from "./useAudio";

export interface Part {
  id: string; // the id of the part's heading
  label: string;
}

const LINK =
  "rounded-pill px-3.5 py-[6px] text-[0.9rem] font-bold whitespace-nowrap no-underline transition-[background-color,color] duration-[260ms] ease-[ease-out]";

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
      className={`${LINK} ${p.id === active ? "bg-blue text-on-blue" : "text-blue-ink hover:bg-blue-tint"}`}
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
    // On a phone the row scrolls sideways and fades out at the right edge, so a part cut off there
    // reads as "scroll for more". The extra right padding lets the last part scroll clear of the fade.
    <nav
      className="mt-[22px] flex flex-wrap items-center gap-1 px-(--pad) pt-6 [border-top:1.5px_dashed_var(--rule)] max-sm:mt-3.5 max-sm:[scrollbar-width:none] max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)] max-sm:py-2.5 max-sm:pr-10 max-sm:pl-3.5"
      aria-label="Jump to"
      ref={rowRef}
    >
      <span className="mr-2 text-[0.82rem] font-extrabold text-ink-soft max-sm:hidden" aria-hidden="true">
        Jump to
      </span>
      <PartLinks parts={parts} onJump={onJump} />
    </nav>
  );
}

const BAR =
  "relative top-[12px] flex items-center gap-1 overflow-x-auto rounded-pill bg-paper px-3.5 py-[7px] shadow-[0_1px_2px_rgb(31_42_68/0.06),0_10px_24px_-12px_rgb(31_42_68/0.35)] [scrollbar-width:none] has-[>button]:pl-[7px]";

// Its one movement: it drops in when the card's own row has scrolled away.
const BAR_SHOWN = "jump-bar--shown [transition:opacity_180ms_var(--ease),translate_220ms_var(--ease)]";
const BAR_HIDDEN =
  "invisible -translate-y-2.5 opacity-0 [transition:opacity_180ms_var(--ease),translate_220ms_var(--ease),visibility_0s_linear_220ms]";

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
    // Takes no room in the page (the margin undoes the article's gap); stays at the top while the parts
    // scroll under it.
    <div className="jump-bar-slot sticky top-0 z-6 -mb-[18px] h-0">
      <nav
        className={`jump-bar ${BAR} ${shown ? BAR_SHOWN : BAR_HIDDEN}`}
        aria-label="Jump to, while scrolling"
        aria-hidden={!shown}
        inert={!shown}
      >
        {audio && !audio.failed && (
          <>
            <PlayButton audio={audio} title="audio, from the bar" small />
            <span className="mx-1.5 text-[0.85rem] font-bold whitespace-nowrap text-blue-ink tabular-nums max-sm:hidden">
              {formatTime(audio.time)} / {formatTime(audio.duration)}
            </span>
            <span className="mr-1.5 h-[22px] w-[1.5px] flex-none bg-rule" aria-hidden="true" />
          </>
        )}
        <PartLinks parts={parts} active={active} onJump={onJump} />
      </nav>
    </div>
  );
}
