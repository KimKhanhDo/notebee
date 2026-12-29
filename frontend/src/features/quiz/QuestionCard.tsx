// One question on S4: prompt, hint, then 4 options to tap or a box to type in, and the result once answered.
import { useState } from "react";
import honeyPot from "../../assets/honey-pot.png";
import { BoldText } from "../../components/BoldText";
import { Icon } from "../../components/Icon";
import type { Question, VocabEntry } from "../../types";
import { hintLines, letterBlanks } from "./hint";
import { Cross, Tick } from "./marks";
import { isTyped, QUESTION_TYPE_LABELS, sentenceInHint } from "./modes";

export interface AnswerState {
  userAnswer: string; // the option tapped or the text typed
  correct: boolean;
  save: "saving" | "saved" | "failed";
}

// Options are in Vietnamese when the answer is a meaning.
const NATIVE_OPTIONS = new Set<Question["type"]>(["EN_TO_NATIVE", "CONTEXT_MEANING"]);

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
  const [showHint, setShowHint] = useState(false);
  const typed = isTyped(q);
  const sentence = <BoldText text={q.prompt} />;
  const optionLang = NATIVE_OPTIONS.has(q.type) ? "vi" : undefined;
  const example = word?.exampleFromLesson ?? word?.exampleExtra;

  return (
    <article
      id={`question-${q.id}`}
      className={`paper-block question-card${readOnly ? " question-card--read" : ""}`}
      aria-labelledby={`question-${q.id}-title`}
    >
      <p className="question-card__meta" id={`question-${q.id}-title`}>
        <span className="question-card__number">
          <span className="visually-hidden">Question </span>
          {number}
        </span>
        <span className="visually-hidden"> · </span>
        {QUESTION_TYPE_LABELS[q.type]}
        {lessonTitle && (
          <span className="question-card__lesson">
            <span className="visually-hidden"> · from </span>
            <Icon name="lessons" />
            <span>{lessonTitle}</span>
          </span>
        )}
      </p>
      {q.nativePrompt && (
        <p className="question-card__prompt" lang="vi">
          {q.nativePrompt}
        </p>
      )}
      {/* Under "Show answers" there is no hint, so the sentence it held shows here. */}
      {(!sentenceInHint(q) || readOnly) && <p className="question-card__prompt">{sentence}</p>}

      {word && !readOnly && (
        <div className="hint">
          <button
            type="button"
            className="hint__button"
            aria-expanded={showHint}
            onClick={() => setShowHint((s) => !s)}
          >
            <img src={honeyPot} alt="" width="20" height="20" />
            <span>Hint</span>
          </button>
          {showHint && (
            <p className="hint__box" lang="vi">
              {hintLines(q, word).map((line, i) => (
                <span key={i} className="hint__line">
                  {line}
                </span>
              ))}
              {sentenceInHint(q) && (
                <span className="hint__line hint__line--sentence" lang="en">
                  {sentence}
                </span>
              )}
            </p>
          )}
        </div>
      )}

      {typed ? (
        <TypedAnswer letterBoxes={letterBlanks(q.answer)} answer={answer} onAnswer={onAnswer} />
      ) : (
        <div
          className={`options${options.some((o) => o.length > 28) ? " options--long" : ""}`}
          role="group"
          aria-label={`Options for question ${number}`}
        >
          {options.map((o) => {
            const right = !!answer && o === q.answer;
            const wrong = !!answer && !right && o === answer.userAnswer;
            const state = !answer ? "" : right ? "option--correct" : wrong ? "option--wrong" : "option--other";
            return (
              <button
                key={o}
                type="button"
                lang={optionLang}
                className={`option ${state}`}
                disabled={!!answer}
                aria-pressed={answer?.userAnswer === o}
                onClick={() => onAnswer(o)}
              >
                <span>{o}</span>
                {right && <Tick className="mark mark--right" />}
                {wrong && <Cross className="mark mark--wrong" />}
              </button>
            );
          })}
        </div>
      )}

      {answer && (
        <div className="question-card__result" role="status">
          {answer.correct ? (
            // The green and the tick already say it on screen; a screen reader still hears it.
            <p className="visually-hidden">Correct!</p>
          ) : (
            <div className="question-card__fix">
              <p>
                Not quite. Correct answer: <strong lang={optionLang}>{q.answer}</strong>
              </p>
              {example && (
                <p className="question-card__example">
                  Example: <BoldText text={example} />
                </p>
              )}
            </div>
          )}
          {answer.save === "failed" && (
            <p className="question-card__unsaved" role="alert">
              This answer was not saved.{" "}
              <button type="button" className="link-button" onClick={onRetrySave}>
                Try again
              </button>
            </p>
          )}
        </div>
      )}
    </article>
  );
}

// A typed answer: the empty box shows the letter boxes, faded, until the learner types. Enter sends
// the answer; Enter on an empty box does nothing. Read-only once answered.
function TypedAnswer({ letterBoxes, answer, onAnswer }: { letterBoxes: string } & Pick<Props, "answer" | "onAnswer">) {
  const [text, setText] = useState("");
  const state = !answer ? "" : answer.correct ? "typed-answer--correct" : "typed-answer--wrong";
  return (
    <form
      className="typed-answer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!answer && text.trim()) onAnswer(text.trim());
      }}
    >
      <label>
        <span className="typed-answer__label">Your answer</span>
        <span className="typed-answer__box">
          <input
            type="text"
            className={state}
            value={answer ? answer.userAnswer : text}
            placeholder={letterBoxes}
            readOnly={!!answer}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
          {!answer && !text && (
            <span className="typed-answer__enter" aria-hidden="true">
              Press <kbd>Enter</kbd>
            </span>
          )}
          {answer && (answer.correct ? <Tick className="mark mark--right" /> : <Cross className="mark mark--wrong" />)}
        </span>
      </label>
    </form>
  );
}
