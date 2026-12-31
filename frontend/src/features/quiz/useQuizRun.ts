import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { quizRunQuery, resumedRunQuery } from "../../api/queries";
import type { QuizMode } from "../../types";
import { DEFAULT_KIND } from "./modes";
import { ASK_ONCE } from "./runQuery";

export function useQuizRun(lessonId: string, ready: boolean) {
  const [params, setParams] = useSearchParams();
  const resumeId = params.get("run"); // from "Continue" on the dashboard (S5-AC6)
  const [kind, setKind] = useState<QuizMode>(DEFAULT_KIND);

  const resumed = useQuery({ ...resumedRunQuery(resumeId ?? ""), enabled: ready && !!resumeId, ...ASK_ONCE });
  // Starting a run is a POST, but a query fits: it runs once per page and kind (also under
  // StrictMode), and "Restart" refetches while the current run stays on screen.
  const started = useQuery({ ...quizRunQuery(lessonId, kind), enabled: ready && !resumeId, ...ASK_ONCE });
  // A run of another lesson (an old or edited address) is not opened under this lesson's title.
  const otherLesson = !!resumed.data && resumed.data.lessonId !== lessonId;
  const query = resumeId ? resumed : started;
  const shownKind = (resumeId && resumed.data?.mode) || kind;

  // Leaving the continued run (another kind, or "Restart") starts a new run, as on S4 itself.
  function changeKind(next: QuizMode) {
    setKind(next);
    setParams({}, { replace: true });
  }

  function failure() {
    if (!resumeId) {
      if (!started.isError) return undefined;
      return { message: `Could not start the quiz: ${started.error.message}`, onRetry: () => started.refetch() };
    }
    if (!resumed.isError && !otherLesson) return undefined;
    const reason = resumed.isError ? resumed.error.message : "it belongs to another lesson.";
    return {
      message: `Could not open this quiz run: ${reason}`,
      action: "Start a new quiz",
      onRetry: () => changeKind(kind),
    };
  }

  return {
    run: otherLesson ? undefined : query.data,
    answersSoFar: resumeId ? resumed.data?.answers : undefined,
    loading: query.isPending,
    restarting: query.isFetching,
    kind: shownKind,
    error: failure(),
    runError: query.error,
    changeKind,
    restart: () => (resumeId ? changeKind(shownKind) : started.refetch()),
  };
}
