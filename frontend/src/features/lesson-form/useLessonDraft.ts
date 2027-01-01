import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { queryKeys } from "../../api/queries";
import { emptyDraft, type LessonInfoDraft } from "../../lib/lessonInfo";
import { emptyTranscript, type TranscriptDraft } from "./create";
import type { Refused } from "./tooLong";

interface KeptDraft {
  info: LessonInfoDraft;
  transcript: TranscriptDraft;
  refused?: Refused;
}

// What was typed on S2, kept over a visit to S8 (screens.md, S2, "Going to Settings and back").
export function useLessonDraft() {
  const queryClient = useQueryClient();
  const [kept] = useState(() => queryClient.getQueryData<KeptDraft>(queryKeys.lessonDraft));
  const [info, setInfo] = useState(kept?.info ?? emptyDraft);
  const [transcript, setTranscript] = useState(kept?.transcript ?? emptyTranscript);

  const drop = useCallback(() => queryClient.removeQueries({ queryKey: queryKeys.lessonDraft }), [queryClient]);
  // In an effect, not as it is read: StrictMode reads it twice.
  useEffect(() => drop(), [drop]);

  const keep = (refused?: Refused) =>
    queryClient.setQueryData<KeptDraft>(queryKeys.lessonDraft, { info, transcript, refused });

  return { info, setInfo, transcript, setTranscript, keptRefused: kept?.refused, keep, drop };
}
