// What the owner is told about the quiz, under the title: it could not be made, some words are not
// in it yet, or new questions are being made.
import type { UseMutationResult } from "@tanstack/react-query";
import type { api } from "../../api/client";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { Spinner } from "../../components/Spinner";
import type { Lesson } from "../../types";
import { Notice } from "./Notice";
import { notInQuiz } from "./words";

// AI call 2, started by the page.
export type Generate = UseMutationResult<Awaited<ReturnType<typeof api.generateQuiz>>, Error, void>;

interface Props {
  lesson: Lesson;
  generate: Generate;
  generating: boolean; // the first quiz or new questions are on their way
}

export function QuizNotice({ lesson, generate, generating }: Props) {
  if (!lesson.canEdit) return null;
  const hasQuiz = lesson.status === "READY";
  const stale = lesson.staleVocabIds.length;

  if (!hasQuiz) {
    if (generating || (!generate.isError && lesson.status !== "FAILED")) return null;
    return (
      <Notice tone="error" small>
        <Icon name="alert" />
        <span>
          Quiz failed: could not create the quiz.{generate.isError && ` ${generate.error.message}`} Press &quot;Create
          quiz&quot; to try again.
        </span>
      </Notice>
    );
  }

  if (generate.isPending)
    return (
      <Notice tone="wait" small>
        <Spinner />
        <p>
          Making new questions for {stale === 1 ? "1 word" : `${stale} words`}... The quiz works meanwhile, without
          them.
        </p>
      </Notice>
    );

  if (stale === 0) return null;
  return (
    <Notice tone="info" small>
      <Icon name="info" />
      <p>
        {notInQuiz(
          lesson.vocab.filter((v) => lesson.staleVocabIds.includes(v.id)).map((v) => v.term),
          stale,
        )}
        {generate.isError && ` Could not make them: ${generate.error.message}`}
      </p>
      <Button variant="quiet" size="small" className="ml-auto" onClick={() => generate.mutate()}>
        Try again
      </Button>
    </Notice>
  );
}
