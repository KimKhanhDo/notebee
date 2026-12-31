import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { isNoLongerShared, lessonQuery } from "../../api/queries";
import { LinkOffCard } from "../../components/LinkOffCard";
import { LessonLoadError } from "../../components/LessonLoadError";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { QuizTitle } from "./QuizTitle";
import { QuizRunView } from "./run/QuizRunView";
import { useQuizRun } from "./useQuizRun";

export function QuizPage() {
  const { id = "" } = useParams();
  const lesson = useQuery(lessonQuery(id));
  const ready = lesson.data?.status === "READY";
  const { run, answersSoFar, loading, restarting, kind, error, runError, changeKind, restart } = useQuizRun(id, ready);

  if (lesson.isPending) return <Loading />;
  // Not on "isError": a failed refetch, such as after sharing is turned off, leaves an open run alone.
  if (!lesson.data) return <LessonLoadError error={lesson.error} onRetry={() => lesson.refetch()} />;

  // Sharing was turned off after the lesson was loaded. An open run stays (S3-AC30).
  if (!run && isNoLongerShared(runError)) return <LinkOffCard />;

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
      {!run && title}
      {error && (
        <div className="my-4">
          <LoadError {...error} />
        </div>
      )}
      {loading && <p className="my-4">Loading questions...</p>}
      {run && (
        <QuizRunView
          key={run.sessionId} // a new run starts with fresh answers
          heading={title}
          vocab={lesson.data.vocab}
          back={{ to: PAGE_PATHS.lesson(id), label: "Back to lesson" }}
          showReview
          run={run}
          answersSoFar={answersSoFar}
          kind={kind}
          onKindChange={changeKind}
          onRestart={restart}
          restarting={restarting}
        />
      )}
    </section>
  );
}
