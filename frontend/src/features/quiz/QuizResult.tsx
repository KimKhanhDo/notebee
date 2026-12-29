// The end-of-quiz screen (screens.md, S4-AC11 to S4-AC14): the score block (trophy, the % circled
// in red pen, "12 / 15 correct", a short red-pen word), the buttons "Review" (a lesson quiz only),
// "Restart", "Show answers" and "Back to lesson" ("Back to dashboard" in a review), then the words
// answered wrong with their meanings (and, in a review, their lessons).
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import trophy from "../../assets/trophy.png";
import { praiseFor } from "./praise";
import type { BackLink, RunWord } from "./QuizRunView";
import type { RunResult } from "./result";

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
  // The question that held the focus is gone: move it here so the score is read out next.
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const wrong = result.wrongWords.length;

  return (
    <section className="quiz-result" aria-labelledby="quiz-result-heading">
      <div className="paper-block quiz-score">
        <h2 id="quiz-result-heading" className="visually-hidden" ref={heading} tabIndex={-1}>
          Quiz finished
        </h2>
        <div className="quiz-score__top">
          <img className="quiz-score__trophy" src={trophy} alt="" width="112" height="112" />
          <div className="quiz-score__numbers">
            <span className="quiz-score__circled">
              <span className="quiz-score__percent">{result.percent}%</span>
              <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d="M30 18C70 2 168 4 190 38c16 26-20 52-88 56C40 97 6 78 10 50 13 31 40 15 80 10" />
              </svg>
            </span>
            <p className="quiz-score__of">
              {result.correct} / {result.total} correct
            </p>
          </div>
          <p className="pen quiz-score__praise">{praiseFor(result.percent)}</p>
        </div>

        {saving && (
          <p className="quiz-score__note" role="status">
            Saving answers...
          </p>
        )}
        {!saving && unsaved > 0 && (
          <p className="quiz-score__note quiz-score__note--alert" role="alert">
            {unsaved === 1 ? "1 answer was" : `${unsaved} answers were`} not saved.{" "}
            <button type="button" className="link-button" onClick={onRetrySaves}>
              Try again
            </button>
          </p>
        )}

        <div className="quiz-score__actions">
          {/* Held back while answers are saving, so S6 counts them. */}
          {showReview && (
            <button type="button" className="button" onClick={() => navigate("/review")} disabled={saving}>
              Review
            </button>
          )}
          {/* In a review there is no "Review" button, so "Restart" is the main one. */}
          <button
            type="button"
            className={showReview ? "button button--soft" : "button"}
            onClick={onRestart}
            disabled={restarting || saving}
          >
            Restart
          </button>
          <button
            type="button"
            className="button button--soft"
            aria-expanded={showAnswers}
            aria-controls={answersId}
            onClick={onToggleAnswers}
          >
            Show answers
          </button>
          <Link className="quiz-score__back" to={back.to}>
            {back.label}
          </Link>
        </div>
      </div>

      {wrong > 0 && (
        <div className="paper-block quiz-again">
          <h3>
            Words to study again{" "}
            <span className="quiz-again__count pen">
              {wrong}
              <svg viewBox="0 0 34 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d="M8 5C17 1 30 3 31 13c1 9-9 14-17 14C6 27 2 21 3 14 4 9 9 6 15 5" />
              </svg>
            </span>
          </h3>
          <ul aria-label="Words to study again">
            {result.wrongWords.map((v) => (
              <li key={v.id}>
                <strong>
                  <span className="highlight">{v.term}</span>
                  <span className="visually-hidden">: </span>
                </strong>
                <span lang="vi">{v.meaning}</span>
                {v.lessonTitle && <span className="quiz-again__lesson">{v.lessonTitle}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
