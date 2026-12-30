import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../../api/client";
import { ApiError } from "../../api/http";
import { HTTP_STATUS } from "../../constants/http";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { QUIZ_CHECK_MS } from "../../constants/time";
import { lessonQuery, refresh } from "../../api/queries";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import type { Lesson } from "../../types";
import { EditView } from "./EditView";
import { ReadView } from "./ReadView";

export function LessonDetailPage() {
  const { id = "" } = useParams();
  const lesson = useQuery({
    ...lessonQuery(id),
    // While the first quiz is being made, check again until it is READY or FAILED.
    refetchInterval: (q) => (q.state.data?.status === "GENERATING_QUIZ" ? QUIZ_CHECK_MS : false),
  });
  useListRefreshOnStatusChange(lesson.data?.status);

  if (lesson.isPending) return <Loading />;

  if (lesson.isError) {
    const missing = lesson.error instanceof ApiError && lesson.error.status === HTTP_STATUS.NOT_FOUND;
    if (!missing)
      return <LoadError message={`Could not load lesson: ${lesson.error.message}`} onRetry={() => lesson.refetch()} />;
    return (
      <div role="alert">
        <p>This lesson does not exist.</p>
        <Link to={PAGE_PATHS.lessons}>Back to lessons</Link>
      </div>
    );
  }

  return <LessonView lesson={lesson.data} />;
}

// When a checked lesson's status changes (GENERATING_QUIZ to READY or FAILED), S1's cards are out of date.
function useListRefreshOnStatusChange(status: Lesson["status"] | undefined) {
  const queryClient = useQueryClient();
  const previous = useRef(status);
  useEffect(() => {
    if (previous.current && status && previous.current !== status) void refresh.lessonStatusChanged(queryClient);
    previous.current = status;
  }, [status, queryClient]);
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  // AI call 2: first quiz ("Create quiz") and new questions for changed words ("Done", "Try again").
  const generate = useMutation({
    mutationFn: () => api.generateQuiz(lesson.id),
    onSuccess: (res) => void refresh.lessonSaved(queryClient, res.lesson),
    // The server may have marked the lesson FAILED; show its status.
    onError: () => void refresh.lessonChanged(queryClient, lesson.id),
  });

  function startEditing() {
    generate.reset();
    setEditing(true);
  }

  // "Done" and "Cancel" both end here. Questions only for edited and new words, those changed before a
  // "Cancel" too; the quiz stays available meanwhile.
  function stopEditing(latest: Lesson) {
    setEditing(false);
    if (latest.status === "READY" && latest.staleVocabIds.length > 0) generate.mutate();
  }

  if (editing) return <EditView lesson={lesson} onLeave={stopEditing} />;
  return <ReadView lesson={lesson} generate={generate} onEdit={startEditing} />;
}
