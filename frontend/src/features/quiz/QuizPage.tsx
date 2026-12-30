import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { lessonQuery, quizRunQuery, resumedRunQuery } from "../../api/queries";
import { LessonLoadError } from "../../components/LessonLoadError";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import { PAGE_PATHS } from "../../constants/pagePaths";
import type { QuizMode } from "../../types";
import { DEFAULT_KIND } from "./modes";
import { QuizRunView } from "./QuizRunView";
import { QuizTitle } from "./QuizTitle";
import { ASK_ONCE } from "./runQuery";

export function QuizPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const resumeId = params.get("run"); // from "Continue" on the dashboard (S5-AC6)
  const lesson = useQuery(lessonQuery(id));
  const [kind, setKind] = useState<QuizMode>(DEFAULT_KIND);
  const ready = lesson.data?.status === "READY";

  const resumed = useQuery({ ...resumedRunQuery(resumeId ?? ""), enabled: ready && !!resumeId, ...ASK_ONCE });
  // Starting a run is a POST, but a query fits: it runs once per page and kind (also under
  // StrictMode), and "Restart" refetches while the current run stays on screen.
  const started = useQuery({ ...quizRunQuery(id, kind), enabled: ready && !resumeId, ...ASK_ONCE });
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
  if (lesson.isError) return <LessonLoadError error={lesson.error} onRetry={() => lesson.refetch()} />;

  const title = (
    <QuizTitle title={lesson.data.title} label={`Quiz: ${lesson.data.title}`}>
      {[lesson.data.series, "Lesson quiz"].filter(Boolean).join(" · ")}
    </QuizTitle>
  );

  if (!ready)
    return (
      <section data-medium-wide>
        {title}
        <p className="my-4">This lesson has no quiz yet.</p>
        <Link to={PAGE_PATHS.lesson(id)}>Back to lesson</Link>
      </section>
    );

  return (
    <section data-medium-wide>
      {(!run.data || otherLesson) && title}
      {resumeId && (resumed.isError || otherLesson) && (
        <div className="my-4">
          <LoadError
            message={`Could not open this quiz run: ${resumed.isError ? resumed.error.message : "it belongs to another lesson."}`}
            action="Start a new quiz"
            onRetry={() => startNew(kind)}
          />
        </div>
      )}
      {!resumeId && started.isError && (
        <div className="my-4">
          <LoadError message={`Could not start the quiz: ${started.error.message}`} onRetry={() => started.refetch()} />
        </div>
      )}
      {run.isPending && !run.isError && <p className="my-4">Loading questions...</p>}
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
