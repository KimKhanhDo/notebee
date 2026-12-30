// The top of S1: the search box, the phone's "Filters" button with the number chosen, and "Add lesson".
// On a phone only this bar stays on screen, and "Add lesson" is in the bottom bar instead.
import { ButtonLink } from "../../components/Button";
import { PAGE_PATHS } from "../../constants/pagePaths";

// The paper box of the search and of "Filters".
const BOX = "rounded-(--radius) border border-transparent bg-paper shadow-paper transition-[border-color]";

interface Props {
  text: string; // of the search box
  onText: (text: string) => void;
  filtersId: string;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  chosen: number; // how many filters are set
  canAddLessons: boolean;
}

export function LessonsBar({ text, onText, filtersId, filtersOpen, onToggleFilters, chosen, canAddLessons }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_var(--filters-w)] items-center gap-(--gap) max-md:sticky max-md:top-0 max-md:z-5 max-md:-mx-4 max-md:mb-3 max-md:flex max-md:gap-2.5 max-md:bg-ground max-md:px-4 max-md:py-2.5">
      <div className={`${BOX} relative flex min-w-0 items-center focus-within:border-blue max-md:flex-1`} role="search">
        <svg
          className="pointer-events-none absolute left-4 size-5 fill-none stroke-ink-soft stroke-[2.2] [stroke-linecap:round] max-md:left-3.5"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        {/* The left padding lines the text up with the row titles. No ring of its own: the box turns
            blue. "!" because the ring of ":focus-visible" in theme.css would win. */}
        <input
          className="w-full min-w-0 flex-1 border-0 bg-transparent py-3.5 pr-5.5 pl-11 [font-family:inherit] text-[1.0625rem] leading-[inherit] text-ink placeholder:text-ink-soft focus-visible:shadow-none! max-md:py-2.5 max-md:pr-4 max-md:pl-10.5"
          type="search"
          aria-label="Search"
          placeholder="Search by title"
          value={text}
          onChange={(e) => onText(e.target.value)}
        />
      </div>
      <button
        type="button"
        className={`${BOX} hidden min-h-11 cursor-pointer items-center gap-2 px-4 py-2 [font-family:inherit] text-[length:inherit] leading-[inherit] font-extrabold text-ink max-md:inline-flex max-md:flex-none`}
        aria-expanded={filtersOpen}
        aria-controls={filtersId}
        onClick={onToggleFilters}
      >
        Filters
        {chosen > 0 && (
          <span className="rounded-pill bg-blue px-[7px] text-[0.75rem] text-on-blue">
            {chosen}
            <span className="visually-hidden"> chosen</span>
          </span>
        )}
      </button>
      {canAddLessons && (
        <ButtonLink className="justify-self-center max-md:hidden" to={PAGE_PATHS.addLesson}>
          Add lesson
        </ButtonLink>
      )}
    </div>
  );
}
