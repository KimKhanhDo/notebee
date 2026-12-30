import { TextButton } from "../../components/Button";
import { BoldText } from "./BoldText";
import type { AnswerState } from "./run";

interface Props {
  answer: AnswerState;
  rightAnswer: string;
  lang: string | undefined; // of the right answer
  example: string | undefined;
  onRetrySave: () => void;
}

export function AnswerResult({ answer, rightAnswer, lang, example, onRetrySave }: Props) {
  return (
    <div role="status">
      {answer.correct ? (
        // The green and the tick already say it on screen; a screen reader still hears it.
        <p className="sr-only m-0">Correct!</p>
      ) : (
        <div className="mt-3.5 rounded-sm bg-red-tint px-4 py-3 text-[0.95rem] leading-[1.6] font-semibold [&_strong]:font-bold [&_strong]:text-ink">
          <p className="m-0">
            Not quite. Correct answer: <strong lang={lang}>{rightAnswer}</strong>
          </p>
          {example && (
            <p className="m-0 mt-1 font-medium">
              Example: <BoldText text={example} />
            </p>
          )}
        </div>
      )}
      {answer.save === "failed" && (
        <p className="m-0 mt-3 flex items-center gap-2.5 text-[0.9rem] font-bold text-red-pen" role="alert">
          This answer was not saved.{" "}
          <TextButton className="font-extrabold! text-blue-ink! underline-offset-3" onClick={onRetrySave}>
            Try again
          </TextButton>
        </p>
      )}
    </div>
  );
}
