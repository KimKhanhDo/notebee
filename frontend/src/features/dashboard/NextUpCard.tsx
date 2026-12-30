// "Next up": the words of the mistake list, marked with a yellow highlighter, and at the foot the way
// to review them.
import { Button, ButtonLink } from "../../components/Button";
import type { MistakeWord } from "../../types";
import { DashboardCard } from "./DashboardCard";
import "./dashboard.css";
import { PAGE_PATHS } from "../../constants/pagePaths";

// The number and its line centred, like the numbers in My progress.
const TEXT = "m-0 flex flex-col items-center text-center text-ink-soft";
const BLANK = "dashboard__blank h-[1.35em] bg-highlighter/38 text-md";

interface Props {
  isNew: boolean;
  mistakeListSize: number;
  mistakeWords: MistakeWord[];
}

export function NextUpCard({ isNew, mistakeListSize, mistakeWords }: Props) {
  return (
    // One paper card: the words on top, the review at its foot under a thin line.
    <DashboardCard id="dashboard-next" title="Next up" className="flex flex-col [grid-area:next]">
      {/* The words take the card's free height, so the review sits at its foot, and sit in the middle of it. */}
      <div className="flex flex-1 flex-col">
        {isNew ? (
          <>
            <p className={TEXT}>Words you miss in quizzes will show up here.</p>
            {/* Empty highlighter strokes where the words will go: decoration only. */}
            <div className="my-auto flex flex-col items-center gap-3.5 pt-4" aria-hidden="true">
              <span className={`${BLANK} w-[6.5em]`} />
              <span className={`${BLANK} w-[9em]`} />
              <span className={`${BLANK} w-[7.5em]`} />
            </div>
          </>
        ) : (
          <>
            <p className={TEXT}>
              <span className={`text-3xl leading-[1.05] ${mistakeListSize > 0 ? "pen" : "font-extrabold text-ink"}`}>
                {mistakeListSize}
              </span>{" "}
              {mistakeListSize === 1 ? "word you keep missing" : "words you keep missing"}
            </p>
            {mistakeWords.length > 0 && (
              // One word per line, the most recently missed on top, centred under the number.
              <ul
                className="my-auto flex list-none flex-col items-center gap-3 px-0 pt-4 pb-0"
                aria-label="Words you keep missing"
              >
                {mistakeWords.map((w) => (
                  <li key={w.vocabId}>
                    <span className="dashboard__word relative isolate px-px text-md font-bold text-on-highlighter">
                      {w.term}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <div className="mt-6 flex flex-col gap-3.5 border-t border-rule pt-5">
        <p className="m-0 text-center leading-[1.4] font-semibold text-balance text-ink-soft">
          {/* The block above already names the words, so this line says what a review does for them. */}
          {isNew
            ? "Answer a few questions first, then come back to review."
            : mistakeListSize > 0
              ? `A quick review now helps ${mistakeListSize === 1 ? "it" : "them"} stick.`
              : "All clear! Review everything you've studied to keep it fresh."}
        </p>
        {/* S6 opens with "My mistakes", or "Everything I've studied" when the list is empty.
            A new learner has nothing to review yet. "!" because every button is already bold. */}
        {isNew ? (
          <Button disabled className="font-extrabold!">
            Review
          </Button>
        ) : (
          <ButtonLink to={PAGE_PATHS.review} className="font-extrabold!">
            Review
          </ButtonLink>
        )}
      </div>
    </DashboardCard>
  );
}
