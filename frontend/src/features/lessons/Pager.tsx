// S1 pages under the list (S1-AC13): "1-8 of 47 lessons", round Previous and Next,
// and the page numbers, the current one circled in blue pen.
import { pageButtons, type Page } from "./pages";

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
    <nav className="pager" aria-label="Pages">
      <p className="pager__info">
        {start + 1}-{end} of {total} {total === 1 ? "lesson" : "lessons"}
      </p>
      {pageCount > 1 && (
        <div className="pager__pages">
          <button
            type="button"
            className="pager__step"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
          >
            <Chevron d="m15 5-7 7 7 7" />
          </button>
          {pageButtons(page, pageCount).map((b, i) =>
            b === "gap" ? (
              <span key={`gap-${i}`} className="pager__gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={b}
                type="button"
                className="pager__page"
                aria-label={`Page ${b}`}
                aria-current={b === page ? "page" : undefined}
                onClick={() => b !== page && onPage(b)}
              >
                {b}
                <svg
                  className={b === page ? "pager__ring" : "pager__ring pager__ring--hover"}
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
            className="pager__step"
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
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
