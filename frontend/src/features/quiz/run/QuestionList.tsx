import type { Question } from "../../../types";
import { QuestionCard } from "./QuestionCard";
import type { Answers, RunWord } from "./run";

interface Props {
  questions: Question[]; // the ones to show
  runQuestions: Question[]; // all of them, so that a card keeps its number when others are hidden
  options: Record<string, string[]>; // by question id
  words: Map<string, RunWord>; // by word id
  answers: Answers;
  onAnswer: (question: Question, userAnswer: string) => void;
  onRetrySave: (question: Question) => void;
  readOnly?: boolean;
  id?: string;
}

export function QuestionList(props: Props) {
  const { questions, runQuestions, options, words, answers, onAnswer, onRetrySave, readOnly, id } = props;
  return (
    <div className="grid gap-4" id={id}>
      {questions.map((q) => {
        const word = words.get(q.vocabId);
        return (
          <QuestionCard
            key={q.id}
            number={runQuestions.indexOf(q) + 1}
            question={q}
            options={options[q.id]}
            word={word}
            lessonTitle={word?.lessonTitle}
            answer={answers[q.id]}
            onAnswer={(userAnswer) => onAnswer(q, userAnswer)}
            onRetrySave={() => onRetrySave(q)}
            readOnly={readOnly}
          />
        );
      })}
    </div>
  );
}
