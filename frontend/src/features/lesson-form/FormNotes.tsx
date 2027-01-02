import type { AiUsage } from "../../types";
import { freeLessonsStopped } from "./create";
import type { Failure } from "./failure";
import { FailureNote } from "./FailureNote";
import { KeyNote } from "./KeyNote";

interface Props {
  usage?: AiUsage;
  failure?: Failure;
  onToSettings: () => void;
}

export function FormNotes({ usage, failure, onToSettings }: Props) {
  const stopped = freeLessonsStopped(usage);
  return (
    <>
      {stopped === "BUDGET" && (
        <KeyNote className="mb-5.5" title="Free lessons are paused until next month" onAddKey={onToSettings}>
          Notebee has used up its free AI budget for this month. Add your own AI key to keep adding lessons now. Your
          lessons, quizzes and reviews all still work.
        </KeyNote>
      )}
      {usage && stopped === "TODAY" && (
        <KeyNote
          className="mb-5.5"
          title={`You have used today's ${usage.freeLessonsPerDay} free lessons`}
          onAddKey={onToSettings}
        >
          Add your own AI key to keep adding lessons now, or come back tomorrow. Your lessons, quizzes and reviews all
          still work.
        </KeyNote>
      )}
      {failure?.noTriesLeft && !usage?.aiKey && (
        <KeyNote className="mb-5.5" title={failure.title} onAddKey={onToSettings}>
          {failure.text}
        </KeyNote>
      )}
      {failure && !failure.noTriesLeft && (
        <FailureNote
          title={failure.title}
          text={failure.text}
          onCheckKey={failure.keyRefused ? onToSettings : undefined}
        />
      )}
    </>
  );
}
