// S5 Dashboard, the home page (screens.md, "S5 - Dashboard"): the learner's own streak, studied
// lessons, learned words and mistake list, the lesson to continue, and answers this week.
// Layout (screens.md, S5 "Layout"): Continue and the streak on top, My progress below, Next up on the right.
// A new learner sees "Start here" in place of Continue, and a Next up with nothing to review yet;
// a learner who has answered before but has nothing to continue sees "Welcome back".
import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { useDashboard, useMe } from "../../api/queries";
import { chartBars } from "./chart";
import { greeting } from "./greeting";
import { ProgressInfo } from "./ProgressInfo";
import "./dashboard.css";
import { Loading } from "../../components/Loading";
import { ThemeButton } from "../../components/ThemeChoice";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function DashboardPage() {
  const dashboard = useDashboard();
  const me = useMe();
  const [openedAt] = useState(() => new Date()); // the greeting follows the time the page was opened

  return (
    <section className="dashboard">
      <div className="page-header">
        <h1>{greeting(openedAt, me.data?.name)}</h1>
        <ThemeButton />
      </div>
      {dashboard.isPending && <Loading shape="dashboard" />}
      {dashboard.isError && (
        <div role="alert" className="block">
          <p>Could not load your progress: {dashboard.error.message}</p>
          <button type="button" className="button" onClick={() => dashboard.refetch()}>
            Try again
          </button>
        </div>
      )}
      {dashboard.data && <DashboardView {...dashboard.data} />}
    </section>
  );
}

function DashboardView({
  streak,
  studiedLessons,
  learnedWords,
  mistakeListSize,
  mistakeWords,
  continueLesson,
  answersPerDay,
  totalAnswers,
}: NonNullable<ReturnType<typeof useDashboard>["data"]>) {
  const bars = chartBars(answersPerDay);
  const isNew = totalAnswers === 0;
  return (
    <div className="dashboard__grid">
      <div className="dashboard__top">
        {continueLesson && (
          <section className="block dashboard__continue" aria-labelledby="dashboard-continue">
            <h2 id="dashboard-continue">Continue</h2>
            <p className="dashboard__lesson">{continueLesson.title}</p>
            {/* Only "In progress": the last score would read as progress beside the bar (screens.md, S5). */}
            <span className="tag">In progress</span>
            <div className="dashboard__continue-foot">
              <span className="dashboard__progress" aria-hidden="true">
                <span
                  style={{
                    width: `${(100 * continueLesson.answeredCount) / Math.max(continueLesson.questionCount, 1)}%`,
                  }}
                />
              </span>
              <div className="dashboard__continue-row">
                <p className="dashboard__answered">
                  {continueLesson.answeredCount} of {plural(continueLesson.questionCount, "question", "questions")}
                </p>
                <Link className="button" to={`/lessons/${continueLesson.id}/quiz?run=${continueLesson.sessionId}`}>
                  Continue
                </Link>
              </div>
            </div>
          </section>
        )}
        {!continueLesson && (
          <section className="block dashboard__continue" aria-labelledby="dashboard-start">
            <h2 id="dashboard-start">{isNew ? "Start here" : "Welcome back"}</h2>
            <p className="dashboard__lesson">{isNew ? "Choose your first lesson" : "Pick your next lesson"}</p>
            <p className="dashboard__start-text">
              {isNew ? "Open a lesson, read its notes, then take the quiz." : "Read its notes, then take the quiz."}
            </p>
            <div className="dashboard__continue-foot dashboard__start-foot">
              <Link className="button" to="/lessons">
                Lessons
              </Link>
            </div>
          </section>
        )}

        <section className="block dashboard__streak" aria-labelledby="dashboard-streak">
          <h2 id="dashboard-streak">Streak</h2>
          {streak > 0 ? (
            <p className="dashboard__streak-text pen">
              <StreakCircle n={streak} />{" "}
              <span className="dashboard__streak-words">{streak === 1 ? "day in a row!" : "days in a row!"}</span>
            </p>
          ) : (
            // At 0 the number still gets its red-pen circle, with the way to start one under it.
            // A new learner gets a grey dashed circle instead: a streak not started, not a bad mark.
            <div className={isNew ? "dashboard__streak-zero is-new" : "dashboard__streak-zero"}>
              <p className="dashboard__streak-text pen">
                <StreakCircle n={0} />{" "}
                <span className="dashboard__streak-words">
                  days<span className="visually-hidden">. </span>
                </span>
              </p>
              <p className="dashboard__streak-hint">Finish a quiz today to start {isNew ? "your" : "a new"} streak.</p>
            </div>
          )}
        </section>
      </div>

      <section className="block dashboard__progress-block" aria-labelledby="dashboard-progress">
        <div className="dashboard__progress-head">
          <h2 id="dashboard-progress">My progress</h2>
          <ProgressInfo />
        </div>
        <div className="dashboard__progress-body">
          <dl className="dashboard__stats">
            <div>
              <dt>Studied lessons</dt>
              <dd>{studiedLessons}</dd>
            </div>
            <div>
              <dt>Learned words</dt>
              <dd>{learnedWords}</dd>
            </div>
          </dl>
          <div className="dashboard__week">
            <h3>Answers, last 7 days</h3>
            <ul className="dashboard__chart" aria-label="Answers in the last 7 days">
              {bars.map((b, i) => (
                <li key={b.date} className={i === bars.length - 1 ? "is-today" : undefined}>
                  {/* The day comes first for screen readers ("Today, 1 answer"); CSS puts it under the bar. */}
                  <span className="dashboard__day">{b.label}</span>
                  {/* The count rides on top of its bar, so an empty day's 0 sits on the baseline. */}
                  <span className="dashboard__track" style={{ "--percent": b.percent } as CSSProperties}>
                    {/* An empty day shows no "0" over its bar (today keeps its number); screen readers still hear it. */}
                    <span
                      className={
                        b.answers === 0 && i !== bars.length - 1
                          ? "dashboard__count visually-hidden"
                          : "dashboard__count"
                      }
                    >
                      {b.answers}
                      <span className="visually-hidden"> {b.answers === 1 ? "answer" : "answers"}</span>
                    </span>
                    <span className="dashboard__bar" aria-hidden="true" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* One paper card: the words on top, the review at its foot under a thin line. */}
      <section className="block dashboard__next" aria-labelledby="dashboard-next">
        <div className="dashboard__mistakes">
          <h2 id="dashboard-next">Next up</h2>
          {isNew ? (
            <>
              <p className="dashboard__next-empty">Words you miss in quizzes will show up here.</p>
              {/* Empty highlighter strokes where the words will go: decoration only. */}
              <div className="dashboard__blank-words" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </>
          ) : (
            <>
              <p>
                <span className={mistakeListSize > 0 ? "dashboard__mistake-count pen" : "dashboard__mistake-count"}>
                  {mistakeListSize}
                </span>{" "}
                {mistakeListSize === 1 ? "word you keep missing" : "words you keep missing"}
              </p>
              {mistakeWords.length > 0 && (
                <ul className="dashboard__mistake-words" aria-label="Words you keep missing">
                  {mistakeWords.map((w) => (
                    <li key={w.vocabId}>
                      <span className="dashboard__word">{w.term}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <div className="dashboard__review">
          <p>
            {/* The block above already names the words, so this line says what a review does for them. */}
            {isNew
              ? "Answer a few questions first, then come back to review."
              : mistakeListSize > 0
                ? `A quick review now helps ${mistakeListSize === 1 ? "it" : "them"} stick.`
                : "All clear! Review everything you've studied to keep it fresh."}
          </p>
          {/* S6 opens with "My mistakes", or "Everything I've studied" when the list is empty.
              A new learner has nothing to review yet. */}
          {isNew ? (
            <button type="button" className="button" disabled>
              Review
            </button>
          ) : (
            <Link className="button" to="/review">
              Review
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

// The streak number circled in red pen, like a teacher's mark.
function StreakCircle({ n }: { n: number }) {
  return (
    <span className="dashboard__circled">
      {n}
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M8 32C6 10 60 2 88 14c12 8 8 34-26 40C30 60 4 48 10 26" />
      </svg>
    </span>
  );
}
