import { Button, ButtonLink } from "../../components/Button";
import type { MistakeWord } from "../../types";
import { DashboardCard } from "./DashboardCard";
import { PAGE_PATHS } from "../../constants/pagePaths";

const TEXT = "m-0 flex flex-col items-center text-center text-ink-soft";
const BLANK = "rounded-stroke h-[1.35em] bg-highlighter/38 text-md";

interface Props {
  isNew: boolean;
  mistakeListSize: number;
  mistakeWords: MistakeWord[];
}

export function NextUpCard({ isNew, mistakeListSize, mistakeWords }: Props) {
  return (
    <DashboardCard id="dashboard-next" title="Next up" className="flex flex-col [grid-area:next]">
      <div className="flex flex-1 flex-col">
        {isNew ? (
          <>
            <p className={TEXT}>Words you miss in quizzes will show up here.</p>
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
              <ul
                className="my-auto flex list-none flex-col items-center gap-3 px-0 pt-4 pb-0"
                aria-label="Words you keep missing"
              >
                {mistakeWords.map((w) => (
                  <li key={w.vocabId}>
                    <span className="highlighter-stroke relative isolate px-px text-md font-bold text-on-highlighter">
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
          {isNew
            ? "Answer a few questions first, then come back to review."
            : mistakeListSize > 0
              ? `A quick review now helps ${mistakeListSize === 1 ? "it" : "them"} stick.`
              : "All clear! Review everything you've studied to keep it fresh."}
        </p>
        {/* "!": every Button is already bold. */}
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
