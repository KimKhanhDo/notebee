import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { Button, TextButton } from "../../../components/Button";
import { PAGE_PATHS } from "../../../constants/pagePaths";
import type { RunResult } from "./result";
import type { BackLink, RunWord } from "../run/run";
import { ScoreBlock } from "./ScoreBlock";
import { StudyAgain } from "./StudyAgain";

// On a phone the first button has a row of its own, and the others share the next.
const ACTION = "max-sm:flex-1 max-sm:first:basis-full";
const MAIN_ACTION = "px-5! font-extrabold!";
const NOTE = "mx-7 mb-4.5 text-[0.9rem] font-bold max-sm:mx-4.5 max-sm:mb-3.5";

interface Props {
  back: BackLink;
  showReview: boolean;
  result: RunResult<RunWord>;
  onRestart: () => void;
  restarting: boolean;
  saving: boolean; // a failed answer is being sent again
  unsaved: number; // answers that could not be saved
  onRetrySaves: () => void;
  showAnswers: boolean;
  onToggleAnswers: () => void;
  answersId: string; // the element "Show answers" opens
}

export function QuizResult(props: Props) {
  const {
    back,
    showReview,
    result,
    onRestart,
    restarting,
    saving,
    unsaved,
    onRetrySaves,
    showAnswers,
    onToggleAnswers,
    answersId,
  } = props;
  const navigate = useNavigate();
  // The question that held the focus is gone: move it here so the score is read out next.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <section className="grid gap-4" aria-labelledby="quiz-result-heading">
      <div className="rounded-(--radius) bg-paper shadow-paper">
        <h2 id="quiz-result-heading" className="sr-only" ref={heading} tabIndex={-1}>
          Quiz finished
        </h2>
        <ScoreBlock percent={result.percent} correct={result.correct} total={result.total} />

        {saving && (
          <p className={`${NOTE} text-ink-soft`} role="status">
            Saving answers...
          </p>
        )}
        {!saving && unsaved > 0 && (
          <p className={`${NOTE} text-red-pen`} role="alert">
            {unsaved === 1 ? "1 answer was" : `${unsaved} answers were`} not saved.{" "}
            <TextButton className="font-extrabold text-blue-ink!" onClick={onRetrySaves}>
              Try again
            </TextButton>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 px-7 pt-4.5 pb-5.5 [border-top:1px_dashed_var(--rule)] max-sm:gap-2 max-sm:px-4.5 max-sm:pt-3.5 max-sm:pb-4">
          {/* Held back while answers are saving, so S6 counts them. */}
          {showReview && (
            <Button
              size="pill"
              className={`${MAIN_ACTION} ${ACTION}`}
              onClick={() => navigate(PAGE_PATHS.review)}
              disabled={saving}
            >
              Review
            </Button>
          )}
          {/* In a review there is no "Review" button, so "Restart" is the main one. */}
          <Button
            variant={showReview ? "soft" : "primary"}
            size="pill"
            className={showReview ? ACTION : `${MAIN_ACTION} ${ACTION}`}
            onClick={onRestart}
            disabled={restarting || saving}
          >
            Restart
          </Button>
          <Button
            variant="soft"
            size="pill"
            className={`aria-expanded:bg-paper aria-expanded:shadow-[inset_0_0_0_1px_var(--blue)] aria-expanded:hover:bg-blue-light ${ACTION}`}
            aria-expanded={showAnswers}
            aria-controls={answersId}
            onClick={onToggleAnswers}
          >
            Show answers
          </Button>
          <Link
            className="ml-auto px-1 py-1.5 text-[0.92rem] font-bold text-ink-soft underline decoration-transparent underline-offset-4 transition-[color,text-decoration-color] duration-200 hover:text-blue-ink hover:decoration-current max-sm:m-0 max-sm:basis-full max-sm:text-center"
            to={back.to}
          >
            {back.label}
          </Link>
        </div>
      </div>

      {result.wrongWords.length > 0 && <StudyAgain words={result.wrongWords} />}
    </section>
  );
}
