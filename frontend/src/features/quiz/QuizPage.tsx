// S4 Quiz (screens.md, "S4 - Quiz"): a Mixed run starts as soon as the page opens; changing
// the kind of questions starts a new run. From the dashboard's "Continue" (?run=<sessionId>) it goes
// on with that unfinished run instead, in its kind, with the answers already given (S5-AC6).
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { lessonQuery, quizRunQuery, resumedRunQuery } from "../../api/queries";
import type { QuizMode } from "../../types";
import { DEFAULT_KIND } from "./modes";
import { QuizRunView } from "./QuizRunView";
import { Loading } from "../../components/Loading";
import { PAGE_PATHS } from "../../constants/pagePaths";

// A run is drawn or read once: no refetch on focus or reconnect, and gcTime 0 so a kind chosen
// again starts a fresh run.
const ONCE = {
  staleTime: Infinity,
  gcTime: 0,
  retry: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

export function QuizPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const resumeId = params.get("run");
  const lesson = useQuery(lessonQuery(id));
  const [kind, setKind] = useState<QuizMode>(DEFAULT_KIND);
  const ready = lesson.data?.status === "READY";

  const resumed = useQuery({ ...resumedRunQuery(resumeId ?? ""), enabled: ready && !!resumeId, ...ONCE });
  // Starting a run is a POST, but a query fits: it runs once per page and kind (also under
  // StrictMode), and "Restart" refetches while the current run stays on screen.
  const started = useQuery({ ...quizRunQuery(id, kind), enabled: ready && !resumeId, ...ONCE });
  // A run of another lesson (an old or edited address) is not opened under this lesson's title.
  const otherLesson = !!resumed.data && resumed.data.lessonId !== id;
  const run = resumeId ? resumed : started;
  const shownKind = (resumeId && resumed.data?.mode) || kind;

  // Leaving the continued run (another kind, or "Restart") starts a new run, as on S4 itself.
  function startNew(next: QuizMode) {
    setKind(next);
    setParams({}, { replace: true });
  }

  if (lesson.isPending) return <Loading />;
  if (lesson.isError)
    return (
      <div role="alert">
        <p>Could not load lesson: {lesson.error.message}</p>
        <Link to={PAGE_PATHS.lessons}>Back to lessons</Link>
      </div>
    );

  const title = (
    <div className="quiz-title">
      <h1 aria-label={`Quiz: ${lesson.data.title}`}>{lesson.data.title}</h1>
      <p>{[lesson.data.series, "Lesson quiz"].filter(Boolean).join(" · ")}</p>
    </div>
  );

  if (!ready)
    return (
      <section className="quiz quiz--lesson">
        {title}
        <p>This lesson has no quiz yet.</p>
        <Link to={PAGE_PATHS.lesson(id)}>Back to lesson</Link>
      </section>
    );

  return (
    <section className="quiz quiz--lesson">
      {(!run.data || otherLesson) && title}
      {resumeId && (resumed.isError || otherLesson) && (
        <div role="alert">
          <p>
            Could not open this quiz run: {resumed.isError ? resumed.error.message : "it belongs to another lesson."}
          </p>
          <button type="button" onClick={() => startNew(kind)}>
            Start a new quiz
          </button>
        </div>
      )}
      {!resumeId && started.isError && (
        <div role="alert">
          <p>Could not start the quiz: {started.error.message}</p>
          <button type="button" onClick={() => started.refetch()}>
            Try again
          </button>
        </div>
      )}
      {run.isPending && !run.isError && <p>Loading questions...</p>}
      {run.data && !otherLesson && (
        <QuizRunView
          key={run.data.sessionId} // a new run starts with fresh answers
          heading={title}
          vocab={lesson.data.vocab}
          back={{ to: PAGE_PATHS.lesson(id), label: "Back to lesson" }}
          showReview
          run={run.data}
          answersSoFar={resumeId ? resumed.data?.answers : undefined}
          kind={shownKind}
          onKindChange={startNew}
          onRestart={() => (resumeId ? startNew(shownKind) : started.refetch())}
          restarting={run.isFetching}
        />
      )}
    </section>
  );
}
