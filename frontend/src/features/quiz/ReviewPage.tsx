// S6 Review (screens.md, "S6 - Review"): the learner chooses what to review and the kind of
// questions, presses "Start", and the run then works like S4.
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { lessonListQuery, reviewRunQuery, useReviewWordCounts } from "../../api/queries";
import books from "../../assets/books.png";
import bullseye from "../../assets/bullseye.png";
import cardDividers from "../../assets/card-index-dividers.png";
import honeybee from "../../assets/honeybee.png";
import calendar from "../../assets/spiral-calendar.png";
import { Icon } from "../../components/Icon";
import { LevelTag } from "../../components/LevelTag";
import type { LessonSummary, QuizMode, ReviewChoice, StartReviewRequest } from "../../types";
import { KindSwitch } from "./KindSwitch";
import { DEFAULT_KIND } from "./modes";
import { QuizRunView } from "./QuizRunView";
import "./review.css";
import { Loading } from "../../components/Loading";
import { Button } from "../../components/Button";
import { PAGE_PATHS } from "../../constants/pagePaths";

const CHOICES: { value: ReviewChoice; label: string; text: string; picture: string }[] = [
  { value: "MY_MISTAKES", label: "My mistakes", text: "Words you keep getting wrong", picture: bullseye },
  {
    value: "EVERYTHING_STUDIED",
    label: "Everything I've studied",
    text: "Every word you have answered",
    picture: books,
  },
  { value: "THIS_WEEK", label: "This week's lessons", text: "Lessons from the last 7 days", picture: calendar },
  { value: "PICKED_LESSONS", label: "Pick lessons", text: "Choose the lessons yourself", picture: cardDividers },
];

const choiceLabel = (choice: ReviewChoice) => CHOICES.find((c) => c.value === choice)?.label ?? "";

export function ReviewPage() {
  const [request, setRequest] = useState<StartReviewRequest | null>(null);
  const [last, setLast] = useState<StartReviewRequest>(); // the choices come back as they were
  const start = (r: StartReviewRequest) => {
    setLast(r);
    setRequest(r);
  };
  return (
    <section className="quiz quiz--review">
      {request ? (
        <ReviewRunSection request={request} onChange={(r) => (r ? start(r) : setRequest(null))} />
      ) : (
        <ReviewChoices initial={last} onStart={start} />
      )}
    </section>
  );
}

function ReviewChoices({
  initial,
  onStart,
}: {
  initial?: StartReviewRequest;
  onStart: (request: StartReviewRequest) => void;
}) {
  const counts = useReviewWordCounts();
  const lessons = useQuery(lessonListQuery({}));
  const [picked, setPicked] = useState<ReviewChoice | null>(initial?.choice ?? null);
  const [kind, setKind] = useState<QuizMode>(initial?.mode ?? DEFAULT_KIND);
  const [lessonIds, setLessonIds] = useState<string[]>(initial?.lessonIds ?? []);
  const idBase = useId();

  const title = (
    <div className="quiz-title">
      <h1>Review</h1>
      <p>Up to 30 questions from across your lessons.</p>
    </div>
  );

  if (counts.isPending || lessons.isPending)
    return (
      <>
        {title}
        <Loading shape="rows" />
      </>
    );
  if (counts.isError || lessons.isError)
    return (
      <>
        {title}
        <div role="alert">
          <p>Could not load what to review: {(counts.error ?? lessons.error)?.message}</p>
          <button type="button" onClick={() => void Promise.all([counts.refetch(), lessons.refetch()])}>
            Try again
          </button>
        </div>
      </>
    );

  const ready: LessonSummary[] = lessons.data.filter((l) => l.status === "READY");
  // Words with a fresh question, as the server counts the other choices.
  const reviewableWords = (l: LessonSummary) => l.vocabCount - l.staleVocabCount;
  const wordsIn = (ids: string[]) =>
    ready.filter((l) => ids.includes(l.id)).reduce((n, l) => n + reviewableWords(l), 0);
  const countOf = (choice: ReviewChoice) => (choice === "PICKED_LESSONS" ? wordsIn(lessonIds) : counts.data[choice]);
  // The counts are not shown (a cleaner list); a choice with none is faded; "Pick lessons" is open while there are lessons to tick.
  const available = (choice: ReviewChoice) =>
    choice === "PICKED_LESSONS" ? ready.length > 0 : counts.data[choice] > 0;
  // S6 opens with "My mistakes", or "Everything I've studied" when the mistake list is empty.
  const choice = picked ?? (counts.data.MY_MISTAKES > 0 ? "MY_MISTAKES" : "EVERYTHING_STUDIED");
  const canStart = available(choice) && countOf(choice) > 0;
  const nothingAnswered = counts.data.EVERYTHING_STUDIED === 0;

  const toggle = (id: string) => setLessonIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <form
      className="review-choose"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canStart) return;
        onStart(
          choice === "PICKED_LESSONS"
            ? { choice, mode: kind, lessonIds: [...lessonIds].sort() }
            : { choice, mode: kind },
        );
      }}
    >
      {title}

      {nothingAnswered && (
        <p className="review-nudge">
          <img src={honeybee} alt="" width="34" height="34" />
          Answer a few questions in a lesson first. Your words will show up here.
        </p>
      )}

      <fieldset className="review-choices">
        <legend>What to review</legend>
        <div className="review-choices__grid">
          {CHOICES.map((c) => {
            const off = !available(c.value);
            return (
              <label key={c.value} className={`paper-block review-card${off ? " review-card--off" : ""}`}>
                <input
                  type="radio"
                  name="choice"
                  value={c.value}
                  checked={choice === c.value}
                  disabled={off}
                  onChange={() => setPicked(c.value)}
                  aria-labelledby={`${idBase}-${c.value}`}
                  aria-describedby={`${idBase}-${c.value}-text`}
                />
                <img className="review-card__picture" src={c.picture} alt="" width="68" height="68" />
                <span className="review-card__words">
                  <span className="review-card__label" id={`${idBase}-${c.value}`}>
                    {c.label}
                  </span>
                  <span className="review-card__text" id={`${idBase}-${c.value}-text`}>
                    {c.text}
                  </span>
                </span>
                <span className="review-card__ring" aria-hidden="true" />
              </label>
            );
          })}
        </div>
      </fieldset>

      {choice === "PICKED_LESSONS" && (
        <fieldset className="paper-block review-lessons">
          <legend>Tick the lessons to review</legend>
          <p className="review-lessons__count" aria-live="polite">
            {lessonIds.length ? `${lessonIds.length} ticked` : "None ticked"}
          </p>
          <ul className="review-lessons__list">
            {ready.map((l) => (
              <li key={l.id}>
                <label className="review-lesson">
                  <input
                    type="checkbox"
                    checked={lessonIds.includes(l.id)}
                    onChange={() => toggle(l.id)}
                    aria-labelledby={`${idBase}-${l.id}`}
                  />
                  <span className="review-lesson__box" aria-hidden="true">
                    <Icon name="check" />
                  </span>
                  <span className="review-lesson__words">
                    <span className="review-lesson__title" id={`${idBase}-${l.id}`}>
                      {l.title}
                    </span>
                    {l.series && <span className="review-lesson__series">{l.series}</span>}
                  </span>
                  <LevelTag level={l.level} />
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <div className="review-go">
        <KindSwitch kind={kind} onChange={setKind} />
        <Button type="submit" className="review-go__start" disabled={!canStart}>
          Start
        </Button>
      </div>
    </form>
  );
}

function ReviewRunSection({
  request,
  onChange,
}: {
  request: StartReviewRequest;
  onChange: (request: StartReviewRequest | null) => void;
}) {
  // As on S4: a query runs once per request, "Restart" refetches the next 30, and gcTime 0 makes
  // a kind chosen again start a fresh run.
  const run = useQuery({
    ...reviewRunQuery(request),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const total = run.data?.questions.length;
  const heading = (
    <div className="quiz-title">
      <h1>Review</h1>
      <p>
        {choiceLabel(request.choice)}
        {total !== undefined && ` · ${total} ${total === 1 ? "question" : "questions"}`}
      </p>
    </div>
  );
  const change = (
    <Button variant="quiet" className="quiz-panel__back" onClick={() => onChange(null)}>
      <Icon name="swap" />
      Change what to review
    </Button>
  );

  return (
    <>
      {!run.data && heading}
      {run.isError && (
        <div role="alert">
          <p>Could not start the review: {run.error.message}</p>
          <button type="button" onClick={() => run.refetch()}>
            Try again
          </button>
          {change}
        </div>
      )}
      {run.isPending && !run.isError && (
        <>
          <p>Loading questions...</p>
          {change}
        </>
      )}
      {run.data && (
        <QuizRunView
          key={run.data.sessionId} // a new run starts with fresh answers
          heading={heading}
          vocab={run.data.vocab}
          back={{ to: PAGE_PATHS.dashboard, label: "Back to dashboard" }}
          panelAction={change}
          showReview={false}
          run={run.data}
          kind={request.mode}
          onKindChange={(mode) => onChange({ ...request, mode })}
          onRestart={() => run.refetch()}
          restarting={run.isFetching}
        />
      )}
    </>
  );
}
