import { Icon } from "../../../components/Icon";
import type { Question, VocabEntry } from "../../../types";
import { AnswerResult } from "./AnswerResult";
import { BoldText } from "./BoldText";
import { letterBlanks } from "./hint";
import { isTyped, QUESTION_TYPE_LABELS, sentenceInHint } from "../modes";
import { Options } from "./Options";
import { QuestionHint } from "./QuestionHint";
import { cardId, type AnswerState } from "./run";
import { TypedAnswer } from "./TypedAnswer";

// Options are in Vietnamese when the answer is a meaning.
const NATIVE_OPTIONS = new Set<Question["type"]>(["EN_TO_NATIVE", "CONTEXT_MEANING"]);

const PROMPT = "leading-[1.55] font-bold [&_strong]:font-extrabold [&_strong]:text-blue-ink";
const PROMPT_READ_ONLY = "mb-3 text-base";
const PROMPT_ANSWERING = "mb-4 text-[1.08rem] max-[60rem]:text-base";

interface Props {
  number: number;
  question: Question;
  options: string[]; // already shuffled for this run; empty for typed questions
  word: VocabEntry | undefined;
  lessonTitle?: string; // in a review: the lesson the word comes from
  answer: AnswerState | undefined;
  onAnswer: (userAnswer: string) => void;
  onRetrySave: () => void;
  readOnly?: boolean; // under "Show answers": a little smaller, with no hint
}

export function QuestionCard(props: Props) {
  const { number, question: q, options, word, lessonTitle, answer, onAnswer, onRetrySave, readOnly } = props;
  const titleId = `${cardId(q.id)}-title`;
  const optionLang = NATIVE_OPTIONS.has(q.type) ? "vi" : undefined;
  const prompt = `${PROMPT} ${readOnly ? PROMPT_READ_ONLY : PROMPT_ANSWERING}`;

  return (
    <article
      id={cardId(q.id)}
      className={`scroll-mt-18 rounded-(--radius) bg-paper shadow-paper max-[60rem]:p-4.5 ${readOnly ? "px-5.5 py-4.5" : "px-6 py-5.5"}`}
      aria-labelledby={titleId}
    >
      <p
        className="mb-2.5 flex items-center gap-2.5 text-[0.82rem] font-bold text-ink-soft max-sm:flex-wrap max-sm:gap-y-1"
        id={titleId}
      >
        <span className="grid h-7 min-w-7 place-items-center rounded-[9px] bg-blue-tint px-1.5 text-[0.85rem] font-black text-blue-ink tabular-nums">
          <span className="sr-only">Question </span>
          {number}
        </span>
        <span className="sr-only"> · </span>
        {QUESTION_TYPE_LABELS[q.type]}
        {lessonTitle && (
          <span className="ml-auto inline-flex max-w-[55%] min-w-0 items-center gap-1.5 text-[0.8rem] max-sm:ml-9.5 max-sm:max-w-none max-sm:basis-full [&_svg]:size-3.75 [&_svg]:flex-none">
            <span className="sr-only"> · from </span>
            <Icon name="lessons" />
            <span className="truncate">{lessonTitle}</span>
          </span>
        )}
      </p>
      {q.nativePrompt && (
        <p className={prompt} lang="vi">
          {q.nativePrompt}
        </p>
      )}
      {/* Under "Show answers" there is no hint, so the sentence it held shows here. */}
      {(!sentenceInHint(q) || readOnly) && (
        <p className={prompt}>
          <BoldText text={q.prompt} />
        </p>
      )}

      {word && !readOnly && <QuestionHint question={q} word={word} />}

      {isTyped(q) ? (
        <TypedAnswer letterBoxes={letterBlanks(q.answer)} answer={answer} onAnswer={onAnswer} />
      ) : (
        <Options
          label={`Options for question ${number}`}
          options={options}
          rightAnswer={q.answer}
          answer={answer}
          lang={optionLang}
          readOnly={readOnly}
          onAnswer={onAnswer}
        />
      )}

      {answer && (
        <AnswerResult
          answer={answer}
          rightAnswer={q.answer}
          lang={optionLang}
          example={word?.exampleFromLesson ?? word?.exampleExtra}
          onRetrySave={onRetrySave}
        />
      )}
    </article>
  );
}
