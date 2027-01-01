import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { api } from "../../api/client";
import { QUIZ_CHECK_MS } from "../../constants/time";
import { lessonQuery, refresh } from "../../api/queries";
import { LessonLoadError } from "../../components/LessonLoadError";
import { Loading } from "../../components/Loading";
import type { Lesson } from "../../types";
import { EditView } from "./editing/EditView";
import { ReadView } from "./reading/ReadView";
import { refusalIn } from "./reading/refusal";

export function LessonDetailPage() {
  const { id = "" } = useParams();
  const lesson = useQuery({
    ...lessonQuery(id),
    refetchInterval: (q) => (q.state.data?.status === "GENERATING_QUIZ" ? QUIZ_CHECK_MS : false),
  });
  useListRefreshOnStatusChange(lesson.data?.status);

  if (lesson.isPending) return <Loading />;

  if (lesson.isError) return <LessonLoadError error={lesson.error} onRetry={() => lesson.refetch()} />;

  return <LessonView lesson={lesson.data} />;
}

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

  const generate = useMutation({
    mutationFn: () => api.generateQuiz(lesson.id),
    // A call changes what is left today, and whether the own key works.
    onSuccess: (res) => {
      void refresh.lessonSaved(queryClient, res.lesson);
      void refresh.aiUsed(queryClient);
    },
    onError: async (error) => {
      // The server may have marked the lesson FAILED; show its status.
      void refresh.lessonChanged(queryClient, lesson.id);
      const usageReloaded = refresh.aiUsed(queryClient);
      // Waited for after a refusal, so that the line never gives a reason from before the call. Not
      // after another error: with the server unreachable, that would hold its message back.
      if (refusalIn(error)) await usageReloaded;
    },
  });

  function startEditing() {
    generate.reset();
    setEditing(true);
  }

  function stopEditing(latest: Lesson) {
    setEditing(false);
    if (latest.status === "READY" && latest.staleVocabIds.length > 0) generate.mutate();
  }

  if (editing) return <EditView lesson={lesson} onLeave={stopEditing} />;
  return <ReadView lesson={lesson} generate={generate} onEdit={startEditing} />;
}
