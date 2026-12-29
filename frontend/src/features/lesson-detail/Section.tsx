// A titled part of the lesson on its own paper block; its heading names it for screen readers and
// tests, and takes the focus when "Jump to" scrolls to it.
import type { ReactNode } from "react";

// About four grammar points show; more scroll inside the list, and Study tips the same. The list
// reaches into the part's right padding, so its scroll bar sits 10px from the part's edge, and the
// text ends as far in as it starts.
export const SCROLL_LIST =
  "reading-scroll my-0 mr-[calc(10px-var(--section-pad-x))] ml-0 max-h-[540px] list-none overflow-y-auto overscroll-contain py-0 pr-[max(20px,calc(var(--section-pad-x)-16px))] pl-0";

// A jumped-to heading is underlined instead of ringed; "!" because the ring of ":focus-visible" in
// theme.css would win.
const HEADING =
  "text-lg font-extrabold text-blue-ink focus-visible:underline focus-visible:decoration-blue focus-visible:decoration-2 focus-visible:underline-offset-[6px] focus-visible:shadow-none!";

// It lands just under the part's top edge.
const PLAIN_HEADING = "mx-0 mt-0 mb-3.5 scroll-mt-[calc(var(--cap-top)+var(--section-pad))]";

// Over a list that scrolls, the heading stays put under the part's top edge. Its box reaches from the
// edge to the list and across the whole part, so no text shows around it.
const STAYING_HEADING =
  "lesson-section__stays mx-[calc(-1*var(--section-pad-x))] mt-[calc(var(--section-radius)-var(--section-pad))] mb-0 scroll-mt-[calc(var(--cap-top)+var(--section-radius))] bg-paper px-(--section-pad-x) pt-[calc(var(--section-pad)-var(--section-radius))] pb-3.5";

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const stays = id === "grammar" || id === "tips";
  return (
    <section
      className="lesson-section min-w-0 rounded-(--section-radius) bg-paper px-(--section-pad-x) pt-(--section-pad) shadow-paper"
      aria-labelledby={id}
    >
      <h2 id={id} className={`${HEADING} ${stays ? STAYING_HEADING : PLAIN_HEADING}`} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </section>
  );
}
