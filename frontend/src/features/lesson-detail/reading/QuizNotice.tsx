import type { UseMutationResult } from "@tanstack/react-query";
import type { api } from "../../../api/client";
import { Button, ButtonLink } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { Spinner } from "../../../components/Spinner";
import { REMAKES_PER_DAY, WORDS_PER_CALL } from "../../../constants/limits";
import { PAGE_PATHS } from "../../../constants/pagePaths";
import { counted } from "../../../lib/format";
import type { AiUsage, Lesson } from "../../../types";
import { Notice } from "../Notice";
import { notInQuiz } from "../words";
import { otherErrorIn, refusalOf, type FirstRefusal, type Refusal } from "./refusal";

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

// What the red line says instead of "Press Create quiz", and its button to S8.
const WHAT_TO_DO: Record<FirstRefusal, { why: string; button: string }> = {
  KEY: {
    why: 'Your AI key does not work any more. Check it in Settings, then press "Create quiz".',
    button: "Check my key",
  },
  TRIES: {
    why: "You have tried too many times today. Come back tomorrow, or add your own AI key.",
    button: "Add my key",
  },
};

interface Props {
  lesson: Lesson;
  generate: Generate;
  generating: boolean; // the first quiz or new questions
  usage?: AiUsage;
  firstRefusal?: FirstRefusal;
}

export function QuizNotice({ lesson, generate, generating, usage, firstRefusal }: Props) {
  if (!lesson.canEdit) return null;
  const hasQuiz = lesson.status === "READY";
  const stale = lesson.staleVocabIds.length;

  if (!hasQuiz) {
    if (generating || (!generate.isError && lesson.status !== "FAILED")) return null;
    return <FirstQuizFailed error={generate.error} refusal={firstRefusal} />;
  }

  if (generate.isPending) {
    const inThisCall = usage && !usage.aiKey ? Math.min(stale, WORDS_PER_CALL) : stale;
    return (
      <Notice tone="wait" small icon={<Spinner />}>
        Making new questions for {counted(inThisCall, "word")}... The quiz works meanwhile, without them.
      </Notice>
    );
  }

  if (stale === 0) return null;
  return <WordsNotInQuiz lesson={lesson} generate={generate} usage={usage} />;
}

function FirstQuizFailed({ error, refusal }: { error: Error | null; refusal?: FirstRefusal }) {
  const otherError = otherErrorIn(error);

  return (
    <Notice
      tone="error"
      small
      icon={<Icon name="alert" />}
      action={
        refusal && (
          <ButtonLink variant="onRed" size="small" to={PAGE_PATHS.settings}>
            {WHAT_TO_DO[refusal].button}
          </ButtonLink>
        )
      }
    >
      Quiz failed: could not create the quiz.{" "}
      {refusal ? (
        <span className="font-semibold">{WHAT_TO_DO[refusal].why}</span>
      ) : (
        <>{otherError && `${otherError.message} `}Press &quot;Create quiz&quot; to try again.</>
      )}
    </Notice>
  );
}

function WordsNotInQuiz({ lesson, generate, usage }: Pick<Props, "lesson" | "generate" | "usage">) {
  const refusal = refusalOf(generate.error, usage);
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
