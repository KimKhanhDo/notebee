import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../api/client";
import { refresh, useAiUsage } from "../../api/queries";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { createRequest } from "./create";
import { failureOf, isTooLong, type Failure } from "./failure";
import { contentOf, type Refused } from "./tooLong";
import type { useLessonDraft } from "./useLessonDraft";

interface Try {
  controller: AbortController;
  content?: Refused;
}

export function useCreateLesson({ info, transcript, keptRefused, drop }: ReturnType<typeof useLessonDraft>) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [failure, setFailure] = useState<Failure>();
  const [refused, setRefused] = useState(keptRefused);
  const stop = useRef<AbortController>(undefined);
  const usageLoaded = useAiUsage().isSuccess;
  // The usage has loaded since the refusal, so it alone says what is left.
  if (failure?.noFreeLesson && usageLoaded) setFailure(undefined);

  // Each try has its own controller, so a cancelled try that settles late is not taken for a newer one.
  const create = useMutation({
    mutationFn: ({ controller }: Try) => {
      const { body, pdf } = createRequest(info, transcript);
      return api.createLesson(body, pdf, controller.signal);
    },
    onSuccess: async (lesson, { controller }) => {
      drop();
      await refresh.lessonInfoSaved(queryClient, lesson);
      if (!controller.signal.aborted) void navigate(PAGE_PATHS.lesson(lesson.id));
    },
    onError: async (err, { controller, content }) => {
      const failed = failureOf(err);
      // Waited for, so that this red note does not flash before the new number is there.
      if (failed.noFreeLesson) await refresh.aiUsed(queryClient);
      if (controller.signal.aborted) return; // cancelled: the form is already back
      if (isTooLong(err)) setRefused(content);
      else setFailure(failed);
    },
    // Not waited for: the form or the new lesson must not be held back by it.
    onSettled: (_lesson, error) => {
      if (error && failureOf(error).noFreeLesson) return; // onError has reloaded it
      void refresh.aiUsed(queryClient);
    },
  });

  const send = () => {
    setFailure(undefined);
    stop.current = new AbortController();
    create.mutate({ controller: stop.current, content: contentOf(transcript) });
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
    refused,
    clearFailure: () => setFailure(undefined),
  };
}
