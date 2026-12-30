export type QuizMode = "MULTIPLE_CHOICE" | "FILL_IN" | "MIXED";

export type QuestionType =
  | "FILL_TYPING"
  | "NATIVE_TO_EN_TYPING"
  | "MCQ_FILL"
  | "MCQ_SITUATION"
  | "MCQ_CORRECT_USAGE"
  | "EN_TO_NATIVE"
  | "NATIVE_TO_EN_CHOICE"
  | "CONTEXT_MEANING";

export interface Question {
  id: string;
  vocabId: string;
  type: QuestionType;
  nativePrompt?: string;
  prompt: string;
  options?: string[];
  answer: string; // the exact form that fits the blank
  acceptedAnswers?: string[];
  stale: boolean;
  createdAt: string;
}

export interface Attempt {
  id: string;
  userId: string;
  sessionId: string;
  questionId: string;
  vocabId: string;
  questionType: QuestionType;
  userAnswer: string;
  correct: boolean;
  answeredAt: string;
}

export interface QuizSession {
  id: string;
  userId: string;
  lessonId?: string;
  mode: QuizMode;
  questionCount: number;
  questionIds: string[];
  startedAt: string;
}

export interface StartQuizRequest {
  mode: QuizMode;
}

export interface QuizRun {
  sessionId: string;
  questions: Question[];
}

export type RunAnswer = Pick<Attempt, "questionId" | "userAnswer" | "correct">;

export interface ResumedQuizRun extends QuizRun {
  lessonId: string;
  mode: QuizMode;
  answers: RunAnswer[];
}

export type CreateAttemptRequest = Pick<Attempt, "sessionId" | "questionId" | "userAnswer" | "correct">;
