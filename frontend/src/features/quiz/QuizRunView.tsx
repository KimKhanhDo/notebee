// One quiz run on S4 or S6, in two columns (screens.md, "S4 - Quiz", "Layout"): the heading and the
// questions on the left; on the right a panel that stays in view, with the count, the progress bar,
// one numbered square per question, "Kind of questions", "Show mistakes", "Restart" and the way back.
// After the last answer, the end-of-quiz screen takes the place of the questions.
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { api } from "../../api/client";
import { refresh } from "../../api/queries";
import { Icon } from "../../components/Icon";
import type { Question, QuizMode, QuizRun, RunAnswer, VocabEntry } from "../../types";
import { isCorrect } from "./check";
import { KindSwitch } from "./KindSwitch";
import { isTyped } from "./modes";
import { QuestionCard, type AnswerState } from "./QuestionCard";
import { QuizResult } from "./QuizResult";
import { runResult } from "./result";
import { shuffled } from "./select";
import "./quiz.css";

// Where "Back to lesson" (S4) or "Back to dashboard" (S6) leads.
export interface BackLink {
  to: string;
  label: string;
}

// A run's word; in a review it carries the name of its lesson, shown on each question and in the end list.
export type RunWord = VocabEntry & { lessonTitle?: string };

interface Props {
  heading: ReactNode; // the top of the left column: the lesson title on S4
  vocab: RunWord[]; // the words the run's questions are about
  back: BackLink; // under the score at the end; also in the panel unless panelAction replaces it
  panelAction?: ReactNode; // the panel's last button during the run (S6: "Change what to review")
  showReview: boolean; // "Review" on the end-of-quiz screen: in a lesson quiz, not in a review
  run: QuizRun;
  answersSoFar?: RunAnswer[]; // a run continued from S5: the answers already given, shown as given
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
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, AnswerState>>(() =>
    Object.fromEntries(
      (answersSoFar ?? []).map((a) => [a.questionId, { userAnswer: a.userAnswer, correct: a.correct, save: "saved" }]),
    ),
  );
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [ended, setEnded] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const inFlight = useRef(new Set<string>()); // question ids whose answer is being sent, so none is sent twice

  // Options are shuffled once per run; "Restart" starts a new run and shuffles again.
  const options = useMemo(() => Object.fromEntries(run.questions.map((q) => [q.id, shuffled(q.options ?? [])])), [run]);
  const words = useMemo(() => new Map(vocab.map((v) => [v.id, v])), [vocab]);

  const total = run.questions.length;
  const answered = Object.keys(answers).length;
  const saving = Object.values(answers).some((a) => a.save === "saving");
  // The end-of-quiz screen shows once every answer is given and sent, so none is still on its way
  // when the learner leaves; it then stays, even while a failed answer is sent again.
  if (!ended && total > 0 && answered === total && !saving) setEnded(true);

  const visible = run.questions.filter((q) => !mistakesOnly || (answers[q.id] && !answers[q.id].correct));
  const nextOpen = run.questions.find((q) => !answers[q.id]);

  // A pressed square scrolls to its question; when the card is not on screen yet ("Show answers" closed,
  // or "Show mistakes" hiding it), it opens the list and scrolls after that render.
  const pendingScroll = useRef<string | null>(null);
  const scrollToCard = (id: string) => {
    const card = document.getElementById(`question-${id}`);
    card?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    return !!card;
  };
  useEffect(() => {
    if (pendingScroll.current && scrollToCard(pendingScroll.current)) pendingScroll.current = null;
  });

  // A continued run opens at the first question not answered yet (S5-AC6).
  const resumeAt = useRef(answersSoFar?.length ? nextOpen?.id : undefined);
  useEffect(() => {
    if (!resumeAt.current) return;
    document.getElementById(`question-${resumeAt.current}`)?.scrollIntoView?.({ block: "center" });
    resumeAt.current = undefined;
  }, []);

  function goTo(q: Question) {
    if (scrollToCard(q.id)) return;
    pendingScroll.current = q.id;
    if (ended) setShowAnswers(true);
    else setMistakesOnly(false);
  }

  const setSave = (id: string, state: AnswerState["save"]) =>
    setAnswers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], save: state } } : prev));

  function save(q: Question, a: AnswerState) {
    if (inFlight.current.has(q.id)) return;
    inFlight.current.add(q.id);
    setSave(q.id, "saving");
    api
      .createAttempt({ sessionId: run.sessionId, questionId: q.id, userAnswer: a.userAnswer, correct: a.correct })
      .then(() => {
        setSave(q.id, "saved");
        void refresh.answerSaved(queryClient);
      })
      .catch(() => setSave(q.id, "failed"))
      .finally(() => inFlight.current.delete(q.id));
  }

  function answer(q: Question, userAnswer: string) {
    if (answers[q.id]) return;
    const a: AnswerState = {
      userAnswer,
      correct: isCorrect(q, userAnswer, words.get(q.vocabId)?.term),
      save: "saving",
    };
    setAnswers((prev) => ({ ...prev, [q.id]: a }));
    save(q, a);
    // Scroll to the next unanswered question on screen.
    const at = visible.findIndex((x) => x.id === q.id);
    const next = [...visible.slice(at + 1), ...visible.slice(0, at)].find((x) => x.id !== q.id && !answers[x.id]);
    if (!next) return;
    const card = document.getElementById(`question-${next.id}`);
    card?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    // After typing, the keyboard is already in use: go on typing in the next box. Not after a tap,
    // so a phone keyboard does not pop up over the screen.
    if (isTyped(q) && isTyped(next)) card?.querySelector("input")?.focus({ preventScroll: true });
  }

  const questionList = (questions: Question[], readOnly = false, id?: string) => (
    <div className="question-list" id={id}>
      {questions.map((q) => (
        <QuestionCard
          key={q.id}
          number={run.questions.indexOf(q) + 1}
          question={q}
          options={options[q.id]}
          word={words.get(q.vocabId)}
          lessonTitle={words.get(q.vocabId)?.lessonTitle}
          answer={answers[q.id]}
          onAnswer={(userAnswer) => answer(q, userAnswer)}
          onRetrySave={() => save(q, answers[q.id])}
          readOnly={readOnly}
        />
      ))}
    </div>
  );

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
          onRetrySaves={() => unsaved.forEach((q) => save(q, answers[q.id]))}
          showAnswers={showAnswers}
          onToggleAnswers={() => setShowAnswers((s) => !s)}
          answersId="run-answers"
        />
        {/* Every question answered, so the cards only show the result and the correct answer. */}
        {showAnswers && (
          <section aria-labelledby="run-answers-heading">
            <h2 className="quiz-answers__heading" id="run-answers-heading">
              Your answers
            </h2>
            {questionList(run.questions, true, "run-answers")}
          </section>
        )}
      </>
    );
  } else {
    main = (
      <>
        {visible.length === 0 && (
          <p className="paper-block quiz-empty">
            <b>No mistakes so far.</b> Press "Show mistakes" again to see every question.
          </p>
        )}
        {questionList(visible)}
      </>
    );
  }

  return (
    <div className="quiz-run">
      <div className="quiz-run__head">{heading}</div>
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
          <div className="quiz-panel__actions">
            <button
              type="button"
              className="button button--quiet"
              aria-pressed={mistakesOnly}
              onClick={() => setMistakesOnly((m) => !m)}
            >
              <Icon name="mistakes" />
              Show mistakes
            </button>
            <button type="button" className="button button--quiet" onClick={onRestart} disabled={restarting}>
              <Icon name="restart" />
              Restart
            </button>
            {panelAction ?? (
              <Link className="button button--quiet quiz-panel__back" to={back.to}>
                <Icon name="back" />
                {back.label}
              </Link>
            )}
          </div>
        )}
      </QuizPanel>
      <div className="quiz-run__main">{main}</div>
    </div>
  );
}

interface PanelProps {
  questions: Question[];
  answers: Record<string, AnswerState>;
  nextOpen: Question | undefined; // tinted blue: the question to answer next
  ended: boolean;
  onSquare: (q: Question) => void;
  kind: QuizMode;
  onKindChange: (kind: QuizMode) => void;
  restarting: boolean;
  children: ReactNode;
}

function QuizPanel({
  questions,
  answers,
  nextOpen,
  ended,
  onSquare,
  kind,
  onKindChange,
  restarting,
  children,
}: PanelProps) {
  const total = questions.length;
  const answered = Object.keys(answers).length;
  const panel = useRef<HTMLElement>(null);
  // On a phone the panel sits above the questions; once it scrolls away, a slim bar with the count
  // stays at the top of the screen.
  const [panelGone, setPanelGone] = useState(false);
  useEffect(() => {
    const el = panel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([e]) => setPanelGone(!e.isIntersecting && e.boundingClientRect.top < 0));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const count = `${answered} of ${total} answered`;
  return (
    <>
      <div className={`quiz-sticky${panelGone ? " quiz-sticky--on" : ""}`} aria-hidden="true">
        <b>
          {answered} of {total}
        </b>
        <progress value={answered} max={total} tabIndex={-1} />
      </div>
      <aside className="paper-block quiz-panel" ref={panel} aria-label="Quiz progress">
        <p className="quiz-panel__count">{count}</p>
        <progress value={answered} max={total} aria-label="Progress" />
        <ol className="quiz-squares" aria-label="Questions">
          {questions.map((q, i) => {
            const a = answers[q.id];
            const state = a ? (a.correct ? "right" : "wrong") : q === nextOpen ? "next" : "";
            const said = a ? (a.correct ? ", right" : ", wrong") : "";
            return (
              <li key={q.id}>
                <button
                  type="button"
                  className={state && `quiz-squares--${state}`}
                  aria-label={`Question ${i + 1}${said}`}
                  onClick={() => onSquare(q)}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
        {ended && (
          <p className="quiz-panel__legend" aria-hidden="true">
            <span className="quiz-panel__key quiz-panel__key--right">Right</span>
            <span className="quiz-panel__key quiz-panel__key--wrong">Wrong</span>
          </p>
        )}
        <KindSwitch kind={kind} onChange={onKindChange} disabled={restarting} />
        {children}
      </aside>
    </>
  );
}
