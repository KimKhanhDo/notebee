import type { ReactNode } from "react";
import honeybee from "../../../assets/honeybee.png";
import { Button } from "../../../components/Button";
import type { LessonSummary, QuizMode, ReviewChoice, ReviewWordCounts, StartReviewRequest } from "../../../types";
import { KindSwitch } from "../KindSwitch";
import { ReviewChoiceCards } from "./ReviewChoiceCards";
import { ReviewLessonPicker } from "./ReviewLessonPicker";
import { canStart, hasAnsweredNothing, reviewRequest } from "./reviewRules";

interface Props {
  heading: ReactNode;
  counts: ReviewWordCounts;
  lessons: LessonSummary[]; // the ones with a quiz
  choice: ReviewChoice;
  onPick: (choice: ReviewChoice) => void;
  tickedIds: string[];
  onToggle: (id: string) => void;
  kind: QuizMode;
  onKindChange: (kind: QuizMode) => void;
  onStart: (request: StartReviewRequest) => void;
}

export function ReviewForm(props: Props) {
  const { heading, counts, lessons, choice, onPick, tickedIds, onToggle, kind, onKindChange, onStart } = props;
  const startable = canStart(choice, counts, lessons, tickedIds);

  return (
    <form
      className="grid max-w-[54rem] gap-5.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (startable) onStart(reviewRequest(choice, kind, tickedIds));
      }}
    >
      {heading}

      {hasAnsweredNothing(counts) && (
        <p className="flex items-center gap-3.5 rounded-sm bg-blue-tint px-4.5 py-3.5 font-bold text-blue-ink">
          <img className="size-8.5 flex-none" src={honeybee} alt="" width="34" height="34" />
          Answer a few questions in a lesson first. Your words will show up here.
        </p>
      )}

      <ReviewChoiceCards choice={choice} counts={counts} lessons={lessons} onPick={onPick} />

      {choice === "PICKED_LESSONS" && (
        <ReviewLessonPicker lessons={lessons} tickedIds={tickedIds} onToggle={onToggle} />
      )}

      <div className="flex items-end gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3.5">
        <KindSwitch kind={kind} onChange={onKindChange} className="flex-[0_1_26rem] max-sm:flex-none" />
        <Button type="submit" className="ml-auto min-w-42.5 max-sm:ml-0 max-sm:w-full" disabled={!startable}>
          Start
        </Button>
      </div>
    </form>
  );
}
