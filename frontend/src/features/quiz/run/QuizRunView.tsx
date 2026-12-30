import { useMemo, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import type { Question, QuizMode, QuizRun, RunAnswer } from "../../../types";
import { isCorrect } from "./check";
import { QuestionList } from "./QuestionList";
import { QuizPanel } from "./QuizPanel";
import { QuizResult } from "../result/QuizResult";
import { runResult } from "../result/result";
import { mistakesOf, nextToAnswer, type BackLink, type RunWord } from "./run";
import { shuffled } from "../picking/shuffle";
import { useQuestionScroll } from "./useQuestionScroll";
import { useRunAnswers } from "./useRunAnswers";

// The panel styles its buttons from here, as S6 passes its own.
const ACTIONS =
  "mt-4.5 grid gap-2 pt-4.5 [border-top:1px_dashed_var(--rule)] *:justify-start *:text-[0.9rem] max-[60rem]:mt-3 max-[60rem]:grid-cols-[1fr_1fr] max-[60rem]:pt-0 max-[60rem]:[border-top:0] max-[60rem]:*:min-h-10 max-[60rem]:*:px-2 max-[60rem]:*:py-1.5 max-[60rem]:*:text-[0.85rem] max-[60rem]:[&>*:last-child]:col-span-full";

interface Props {
  heading: ReactNode;
  vocab: RunWord[]; // the words the run's questions are about
  back: BackLink;
  panelAction?: ReactNode; // takes the place of the way back in the panel
  showReview: boolean; // "Review" on the end-of-quiz screen
  run: QuizRun;
  answersSoFar?: RunAnswer[]; // of a continued run
  kind: QuizMode;
  onKindChange: (kind: QuizMode) => void; // starts a new run in that kind
  onRestart: () => void;
  restarting: boolean;
}

export function QuizRunView(props: Props) {
  const {
    heading,
    vocab,
    back,
    panelAction,
    showReview,
    run,
    answersSoFar,
    kind,
    onKindChange,
    onRestart,
    restarting,
  } = props;
  const { answers, saving, add, sendAgain } = useRunAnswers(run.sessionId, answersSoFar);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [ended, setEnded] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);

  // Once per run: "Restart" starts a new run, so the options are shuffled again.
  const options = useMemo(() => Object.fromEntries(run.questions.map((q) => [q.id, shuffled(q.options ?? [])])), [run]);
  const words = useMemo(() => new Map(vocab.map((v) => [v.id, v])), [vocab]);

  const total = run.questions.length;
  // The end-of-quiz screen waits until every answer is sent, so that none is on its way when the
  // learner leaves. It then stays while a failed one is sent again.
  if (!ended && total > 0 && Object.keys(answers).length === total && !saving) setEnded(true);

  const visible = mistakesOnly ? mistakesOf(run.questions, answers) : run.questions;
  const nextOpen = run.questions.find((q) => !answers[q.id]);
  const scroll = useQuestionScroll(answersSoFar?.length ? nextOpen?.id : undefined);

  function goTo(q: Question) {
    scroll.goTo(q.id, () => (ended ? setShowAnswers(true) : setMistakesOnly(false)));
  }

  function answer(q: Question, userAnswer: string) {
    if (answers[q.id]) return;
    add(q.id, userAnswer, isCorrect(q, userAnswer, words.get(q.vocabId)?.term));
    const next = nextToAnswer(visible, answers, q.id);
    if (next) scroll.goOn(q, next);
  }

  const cards = {
    runQuestions: run.questions,
    options,
    words,
    answers,
    onAnswer: answer,
    onRetrySave: (q: Question) => sendAgain(q.id),
  };

  let main: ReactNode;
  if (ended) {
    // The question cards are gone, so an answer that could not be saved is retried from here.
    const unsaved = run.questions.filter((q) => answers[q.id].save === "failed");
    main = (
      <>
        <QuizResult
          back={back}
          showReview={showReview}
          result={runResult(run.questions, answers, vocab)}
          onRestart={onRestart}
          restarting={restarting}
          saving={saving}
          unsaved={unsaved.length}
          onRetrySaves={() => unsaved.forEach((q) => sendAgain(q.id))}
          showAnswers={showAnswers}
          onToggleAnswers={() => setShowAnswers((s) => !s)}
          answersId="run-answers"
        />
        {showAnswers && (
          <section aria-labelledby="run-answers-heading">
            <h2 className="mt-2 mb-3 text-md font-extrabold text-ink-soft" id="run-answers-heading">
              Your answers
            </h2>
            <QuestionList {...cards} questions={run.questions} readOnly id="run-answers" />
          </section>
        )}
      </>
    );
  } else {
    main = (
      <>
        {visible.length === 0 && (
          <p className="rounded-(--radius) bg-paper p-(--pad) text-center text-ink-soft shadow-paper">
            <b className="mb-1 block text-[1.05rem] text-ink">No mistakes so far.</b> Press "Show mistakes" again to see
            every question.
          </p>
        )}
        <QuestionList {...cards} questions={visible} />
      </>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 [grid-template-areas:'head'_'panel'_'main'] min-[60rem]:grid-cols-[minmax(0,1fr)_300px] min-[60rem]:grid-rows-[auto_1fr] min-[60rem]:items-start min-[60rem]:gap-x-(--gap) min-[60rem]:gap-y-5 min-[60rem]:[grid-template-areas:'head_.'_'main_panel']">
      <div className="[grid-area:head]">{heading}</div>
      <QuizPanel
        questions={run.questions}
        answers={answers}
        nextOpen={ended ? undefined : nextOpen}
        ended={ended}
        onSquare={goTo}
        kind={kind}
        onKindChange={onKindChange}
        restarting={restarting}
      >
        {!ended && (
          <div className={ACTIONS}>
            <Button
              variant="quiet"
              className="aria-pressed:bg-blue-tint aria-pressed:shadow-[inset_0_0_0_1.5px_var(--blue)]"
              aria-pressed={mistakesOnly}
              onClick={() => setMistakesOnly((m) => !m)}
            >
              <Icon name="mistakes" />
              Show mistakes
            </Button>
            <Button variant="quiet" onClick={onRestart} disabled={restarting}>
              <Icon name="restart" />
              Restart
            </Button>
            {panelAction ?? (
              <ButtonLink variant="quiet" to={back.to}>
                <Icon name="back" />
                {back.label}
              </ButtonLink>
            )}
          </div>
        )}
      </QuizPanel>
      <div className="grid min-w-0 content-start gap-4 [grid-area:main]">{main}</div>
    </div>
  );
}
