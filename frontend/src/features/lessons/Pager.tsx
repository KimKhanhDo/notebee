// S1 pages under the list (S1-AC13): "1-8 of 47 lessons", round Previous and Next,
// and the page numbers, the current one circled in blue pen.
import { pageButtons, type Page } from "./pages";
import "./lessons.css";

const BUTTON = "relative inline-grid cursor-pointer place-items-center rounded-[50%] bg-transparent [font:inherit]";
const PAGE = `${BUTTON} h-10 min-w-10 border-0 max-md:h-11 max-md:min-w-11`;
const STEP = `${BUTTON} size-8 border-[1.5px] border-[color-mix(in_srgb,var(--ink-soft)_40%,var(--paper))] text-ink-soft transition-[border-color,color] hover:not-disabled:border-blue hover:not-disabled:text-blue disabled:cursor-default disabled:opacity-40 max-md:size-10`;
const RING_SVG =
  "pointer-events-none absolute -inset-0.5 h-[calc(100%+4px)] w-[calc(100%+4px)] fill-none stroke-blue stroke-[2.4] [stroke-linecap:round]";

// A loose hand-drawn circle; the hover one draws itself (see lessons.css).
const RING = "M27 5C15 3 5 10 5 22c0 11 9 18 20 17 11-1 19-8 18-19C42 10 34 4 22 6";

interface Props {
  total: number;
  current: Page;
  onPage: (page: number) => void;
}

export function Pager({ total, current, onPage }: Props) {
  const { page, pageCount, start, end } = current;
  return (
    // At the foot of the sheet.
    <nav
      className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-rule pt-4 pr-7 pb-5 pl-(--text-x) max-md:pt-3 max-md:pr-4 max-md:pb-4"
      aria-label="Pages"
    >
      <p className="m-0 text-sm font-bold text-ink-soft">
        {start + 1}-{end} of {total} {total === 1 ? "lesson" : "lessons"}
      </p>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={`${STEP} mr-2`}
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
          >
            <Chevron d="m15 5-7 7 7 7" />
          </button>
          {pageButtons(page, pageCount).map((b, i) =>
            b === "gap" ? (
              <span key={`gap-${i}`} className="px-0.5 text-ink-soft" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={b}
                type="button"
                className={`${PAGE} ${b === page ? "text-blue-ink" : "text-ink-soft hover:text-blue-ink"}`}
                aria-label={`Page ${b}`}
                aria-current={b === page ? "page" : undefined}
                onClick={() => b !== page && onPage(b)}
              >
                {b}
                <svg
                  className={b === page ? RING_SVG : `${RING_SVG} pager__ring--hover`}
                  viewBox="0 0 48 44"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path pathLength={1} d={RING} />
                </svg>
              </button>
            ),
          )}
          <button
            type="button"
            className={`${STEP} ml-2`}
            aria-label="Next page"
            disabled={page === pageCount}
            onClick={() => onPage(page + 1)}
          >
            <Chevron d="m9 5 7 7-7 7" />
          </button>
        </div>
      )}
    </nav>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg
      className="size-3.5 fill-none stroke-current stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
