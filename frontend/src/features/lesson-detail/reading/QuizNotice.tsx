import type { UseMutationResult } from "@tanstack/react-query";
import type { api } from "../../../api/client";
import { useAiUsage } from "../../../api/queries";
import { Button, ButtonLink } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { Spinner } from "../../../components/Spinner";
import { REMAKES_PER_DAY } from "../../../constants/limits";
import { PAGE_PATHS } from "../../../constants/pagePaths";
import { counted } from "../../../lib/format";
import type { Lesson } from "../../../types";
import { Notice } from "../Notice";
import { notInQuiz } from "../words";
import { firstQuizKeyRefused, otherErrorIn, refusalOf, type Refusal } from "./refusal";

export type Generate = UseMutationResult<Awaited<ReturnType<typeof api.generateQuiz>>, Error, void>;

// What the line of words not in the quiz goes on to say, and its button to S8.
const NOTES: Record<Refusal, { why: string; button: string }> = {
  KEY: { why: "Your AI key does not work any more. Check it in Settings, then try again.", button: "Check my key" },
  BUDGET: {
    why: "Free new questions are paused until next month. Add your own AI key to make them now.",
    button: "Add my key",
  },
  LIMIT: {
    why: `You have made new questions ${REMAKES_PER_DAY} times today. Come back tomorrow, or add your own AI key to make more now.`,
    button: "Add my key",
  },
};

interface Props {
  lesson: Lesson;
  generate: Generate;
  generating: boolean; // the first quiz or new questions
}

export function QuizNotice({ lesson, generate, generating }: Props) {
  if (!lesson.canEdit) return null;
  const hasQuiz = lesson.status === "READY";
  const stale = lesson.staleVocabIds.length;

  if (!hasQuiz) {
    if (generating || (!generate.isError && lesson.status !== "FAILED")) return null;
    return <FirstQuizFailed error={generate.error} />;
  }

  if (generate.isPending)
    return (
      <Notice tone="wait" small icon={<Spinner />}>
        Making new questions for {counted(stale, "word")}... The quiz works meanwhile, without them.
      </Notice>
    );

  if (stale === 0) return null;
  return <WordsNotInQuiz lesson={lesson} generate={generate} />;
}

// Unknown while the last load failed: the numbers from before it may be out of date.
function useLatestUsage() {
  const usage = useAiUsage();
  return usage.isSuccess ? usage.data : undefined;
}

function FirstQuizFailed({ error }: { error: Error | null }) {
  const keyRefused = firstQuizKeyRefused(error, useLatestUsage());
  const otherError = otherErrorIn(error);

  return (
    <Notice
      tone="error"
      small
      icon={<Icon name="alert" />}
      action={
        keyRefused && (
          <ButtonLink variant="onRed" size="small" to={PAGE_PATHS.settings}>
            Check my key
          </ButtonLink>
        )
      }
    >
      Quiz failed: could not create the quiz.{" "}
      {keyRefused ? (
        <span className="font-semibold">
          Your AI key does not work any more. Check it in Settings, then press &quot;Create quiz&quot;.
        </span>
      ) : (
        <>{otherError && `${otherError.message} `}Press &quot;Create quiz&quot; to try again.</>
      )}
    </Notice>
  );
}

function WordsNotInQuiz({ lesson, generate }: { lesson: Lesson; generate: Generate }) {
  const refusal = refusalOf(generate.error, useLatestUsage());
  const otherError = otherErrorIn(generate.error);
  const terms = lesson.vocab.filter((v) => lesson.staleVocabIds.includes(v.id)).map((v) => v.term);

  return (
    <Notice
      tone="info"
      small
      icon={<Icon name="info" />}
      action={
        refusal ? (
          <ButtonLink variant="quiet" size="small" to={PAGE_PATHS.settings}>
            {NOTES[refusal].button}
          </ButtonLink>
        ) : (
          <Button variant="quiet" size="small" onClick={() => generate.mutate()}>
            Try again
          </Button>
        )
      }
    >
      {notInQuiz(terms, lesson.staleVocabIds.length)}{" "}
      {refusal ? (
        <span className="font-semibold">{NOTES[refusal].why}</span>
      ) : (
        otherError && `Could not make them: ${otherError.message}`
      )}
    </Notice>
  );
}
