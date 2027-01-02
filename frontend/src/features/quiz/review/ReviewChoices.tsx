import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { lessonListQuery, useReviewWordCounts } from "../../../api/queries";
import { LoadError } from "../../../components/LoadError";
import { Loading } from "../../../components/Loading";
import type { QuizMode, ReviewChoice, StartReviewRequest } from "../../../types";
import { DEFAULT_KIND } from "../modes";
import { QuizTitle } from "../QuizTitle";
import { ReviewForm } from "./ReviewForm";
import { openingChoice, readyLessons } from "./reviewRules";

interface Props {
  initial?: StartReviewRequest;
  onStart: (request: StartReviewRequest) => void;
}

export function ReviewChoices({ initial, onStart }: Props) {
  const counts = useReviewWordCounts();
  const lessons = useQuery(lessonListQuery({}));
  const [picked, setPicked] = useState<ReviewChoice | null>(initial?.choice ?? null);
  const [kind, setKind] = useState<QuizMode>(initial?.mode ?? DEFAULT_KIND);
  const [lessonIds, setLessonIds] = useState<string[]>(initial?.lessonIds ?? []);

  const title = <QuizTitle title="Review">Up to 30 questions from across your lessons.</QuizTitle>;

  if (counts.isPending || lessons.isPending)
    return (
      <>
        {title}
        <Loading shape="rows" />
      </>
    );
  if (counts.isError || lessons.isError)
    return (
      <>
        {title}
        <div className="my-4">
          <LoadError
            message={`Could not load what to review: ${(counts.error ?? lessons.error)?.message}`}
            onRetry={() => Promise.all([counts.refetch(), lessons.refetch()])}
          />
        </div>
      </>
    );

  const toggle = (id: string) => setLessonIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <ReviewForm
      heading={title}
      counts={counts.data}
      lessons={readyLessons(lessons.data.lessons)}
      choice={picked ?? openingChoice(counts.data)}
      onPick={setPicked}
      tickedIds={lessonIds}
      onToggle={toggle}
      kind={kind}
      onKindChange={setKind}
      onStart={onStart}
    />
  );
}
