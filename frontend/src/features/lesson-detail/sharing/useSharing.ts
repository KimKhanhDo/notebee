import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../api/client";
import { refresh } from "../../../api/queries";
import type { Lesson } from "../../../types";

export type Sharing = ReturnType<typeof useSharing>;

export function useSharing(lesson: Lesson, onFailure: () => void) {
  const qc = useQueryClient();
  const change = useMutation({
    mutationFn: async (turnOn: boolean) => {
      if (turnOn) return (await api.shareLesson(lesson.id)).shareToken;
      await api.stopSharing(lesson.id);
      return undefined;
    },
    onSuccess: (shareToken) => refresh.sharingChanged(qc, lesson.id, shareToken),
  });
  // The switch moves before the server answers, and goes back by itself when the request fails.
  const on = change.isPending ? change.variables : lesson.shareToken !== undefined;

  return {
    on,
    saving: change.isPending,
    error: change.isError
      ? `Could not turn sharing ${change.variables ? "on" : "off"}: ${change.error.message}`
      : undefined,
    toggle: () => {
      if (!change.isPending) change.mutate(!on, { onError: onFailure });
    },
    // Only a failure: "reset()" while saving would drop the request's state too.
    forgetError: () => {
      if (change.isError) change.reset();
    },
  };
}
