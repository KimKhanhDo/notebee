import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../api/client";
import { refresh } from "../../api/queries";
import { PAGE_PATHS } from "../../constants/pagePaths";
import type { LessonInfoDraft } from "../../lib/lessonInfo";
import { createRequest, sourceOf, type TranscriptDraft } from "./create";
import { failureOf, type Failure } from "./failure";

export function useCreateLesson(info: LessonInfoDraft, transcript: TranscriptDraft) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [failure, setFailure] = useState<Failure>();
  const stop = useRef<AbortController>(undefined);

  // Each try has its own controller, so a cancelled try that settles late is told apart from a
  // newer one.
  const create = useMutation({
    mutationFn: (attempt: AbortController) => {
      const { body, pdf } = createRequest(info, transcript);
      return api.createLesson(body, pdf, attempt.signal);
    },
    onSuccess: async (lesson, attempt) => {
      await refresh.lessonInfoSaved(queryClient, lesson);
      if (!attempt.signal.aborted) void navigate(PAGE_PATHS.lesson(lesson.id));
    },
    onError: (err, attempt) => {
      if (attempt.signal.aborted) return; // cancelled: the form is already back
      setFailure(failureOf(err, sourceOf(transcript)));
    },
  });

  const send = () => {
    setFailure(undefined);
    stop.current = new AbortController();
    create.mutate(stop.current);
  };

  const cancel = () => {
    stop.current?.abort();
    create.reset();
  };

  return {
    send,
    cancel,
    sending: create.isPending,
    waiting: create.isPending || create.isSuccess,
    failure,
    clearFailure: () => setFailure(undefined),
  };
}
