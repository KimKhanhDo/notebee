import { useEffect, useRef } from "react";
import { scrollBehavior } from "../../../lib/scrollBehavior";
import type { Question } from "../../../types";
import { isTyped } from "../modes";
import { cardId } from "./run";

const cardOf = (questionId: string) => document.getElementById(cardId(questionId));

function scrollToCard(questionId: string, block: ScrollLogicalPosition) {
  const card = cardOf(questionId);
  card?.scrollIntoView?.({ behavior: scrollBehavior(), block });
  return card;
}

export function useQuestionScroll(openAtId: string | undefined) {
  const waitingFor = useRef<string>(undefined); // asked for while its card was not on screen
  useEffect(() => {
    if (waitingFor.current && scrollToCard(waitingFor.current, "start")) waitingFor.current = undefined;
  });

  const openAt = useRef(openAtId);
  useEffect(() => {
    if (!openAt.current) return;
    cardOf(openAt.current)?.scrollIntoView?.({ block: "center" });
    openAt.current = undefined;
  }, []);

  return {
    // `reveal` puts the card on screen when it is not there.
    goTo(questionId: string, reveal: () => void) {
      if (scrollToCard(questionId, "start")) return;
      waitingFor.current = questionId;
      reveal();
    },
    goOn(from: Question, to: Question) {
      const card = scrollToCard(to.id, "center");
      // Not after a tap, so that a phone keyboard does not pop up (screens.md, "The 💡 hint of a typed question").
      if (isTyped(from) && isTyped(to)) card?.querySelector("input")?.focus({ preventScroll: true });
    },
  };
}
