import type { AiUsage } from "../../types";
import { noFreeLessonLeft } from "./create";
import type { Failure } from "./failure";
import { FailureNote } from "./FailureNote";
import { KeyNote } from "./KeyNote";

export function FormNotes({ usage, failure }: { usage?: AiUsage; failure?: Failure }) {
  const noneLeft = noFreeLessonLeft(usage);
  return (
    <>
      {usage && noneLeft && (
        <KeyNote className="mb-5.5" title={`You have used today's ${usage.freeLessonsPerDay} free lessons`}>
          Add your own AI key to keep adding lessons now, or come back tomorrow. Your lessons, quizzes and reviews all
          still work.
        </KeyNote>
      )}
      {failure && !(failure.noFreeLesson && noneLeft) && <FailureNote title={failure.title} text={failure.text} />}
    </>
  );
}
