import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { lessonListQuery, useReviewWordCounts } from "../../api/queries";
import honeybee from "../../assets/honeybee.png";
import { Button } from "../../components/Button";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import type { QuizMode, ReviewChoice, StartReviewRequest } from "../../types";
import { KindSwitch } from "./KindSwitch";
import { DEFAULT_KIND } from "./modes";
import { QuizTitle } from "./QuizTitle";
import { ReviewChoiceCards } from "./ReviewChoiceCards";
import { ReviewLessonPicker } from "./ReviewLessonPicker";
import { canStart, hasAnsweredNothing, openingChoice, readyLessons, reviewRequest } from "./reviewRules";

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

  const ready = readyLessons(lessons.data);
  const choice = picked ?? openingChoice(counts.data);
  const startable = canStart(choice, counts.data, ready, lessonIds);
  const toggle = (id: string) => setLessonIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <form
      className="grid max-w-[54rem] gap-5.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (startable) onStart(reviewRequest(choice, kind, lessonIds));
      }}
    >
      {title}

      {hasAnsweredNothing(counts.data) && (
        <p className="m-0 flex items-center gap-3.5 rounded-sm bg-blue-tint px-4.5 py-3.5 font-bold text-blue-ink">
          <img className="size-8.5 flex-none" src={honeybee} alt="" width="34" height="34" />
          Answer a few questions in a lesson first. Your words will show up here.
        </p>
      )}

      <ReviewChoiceCards choice={choice} counts={counts.data} lessons={ready} onPick={setPicked} />

      {choice === "PICKED_LESSONS" && <ReviewLessonPicker lessons={ready} tickedIds={lessonIds} onToggle={toggle} />}

      <div className="flex items-end gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3.5">
        <KindSwitch kind={kind} onChange={setKind} className="flex-[0_1_26rem] max-sm:flex-none" />
        <Button type="submit" className="ml-auto min-w-42.5 max-sm:ml-0 max-sm:w-full" disabled={!startable}>
          Start
        </Button>
      </div>
    </form>
  );
}
