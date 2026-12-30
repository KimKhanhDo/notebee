import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { api } from "../../../api/client";
import { refresh } from "../../../api/queries";
import type { RunAnswer } from "../../../types";
import { answersFrom, type AnswerState } from "./run";

export function useRunAnswers(sessionId: string, answersSoFar: RunAnswer[] = []) {
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState(() => answersFrom(answersSoFar));
  const inFlight = useRef(new Set<string>()); // question ids, so that no answer is sent twice

  const setSave = (id: string, save: AnswerState["save"]) =>
    setAnswers((prev) => ({ ...prev, [id]: { ...prev[id], save } }));

  function send(questionId: string, { userAnswer, correct }: AnswerState) {
    if (inFlight.current.has(questionId)) return;
    inFlight.current.add(questionId);
    setSave(questionId, "saving");
    api
      .createAttempt({ sessionId, questionId, userAnswer, correct })
      .then(() => {
        setSave(questionId, "saved");
        void refresh.answerSaved(queryClient);
      })
      .catch(() => setSave(questionId, "failed"))
      .finally(() => inFlight.current.delete(questionId));
  }

  function add(questionId: string, userAnswer: string, correct: boolean) {
    const answer: AnswerState = { userAnswer, correct, save: "saving" };
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
    send(questionId, answer);
  }

  const sendAgain = (questionId: string) => send(questionId, answers[questionId]);
  const saving = Object.values(answers).some((a) => a.save === "saving");

  return { answers, saving, add, sendAgain };
}
