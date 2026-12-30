export type LessonStatus = "GENERATING_QUIZ" | "READY" | "FAILED";
export type Level = "EASY" | "MEDIUM" | "HARD";
export type TranscriptSource = "LINK" | "PASTE" | "PDF" | "NONE";
export type LanguageCode = "vi";

export type PartOfSpeech =
  "NOUN" | "VERB" | "ADJECTIVE" | "ADVERB" | "NOUN_PHRASE" | "VERB_PHRASE" | "PHRASAL_VERB" | "IDIOM" | "EXPRESSION";

export interface Media {
  type: "YOUTUBE" | "AUDIO";
  url: string;
}

export interface Topic {
  id: string;
  name: string;
}

export interface Lesson {
  id: string;
  title: string;
  description?: string;
  level: Level;
  topics: Topic[];
  series?: string;
  source?: string;
  media?: Media;
  nativeLanguage: LanguageCode;
  status: LessonStatus;
  transcriptSource: TranscriptSource;
  transcript: TranscriptSegment[];
  summary?: string;
  vocab: VocabEntry[];
  grammar: GrammarPoint[];
  tips: string[];
  createdAt: string;
  updatedAt: string;
  staleVocabIds: string[];
  canEdit: boolean;
}

export interface TranscriptSegment {
  order: number;
  speaker?: string;
  text: string;
}

export interface VocabEntry {
  id: string;
  term: string;
  partOfSpeech: PartOfSpeech;
  meaning: string;
  exampleFromLesson?: string;
  exampleExtra: string;
  groupName: string;
  fromSource: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface GrammarPoint {
  structure: string;
  usage: string;
  example: string;
}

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

export interface LessonSummary {
  id: string;
  title: string;
  description?: string;
  level: Level;
  topics: Topic[];
  series?: string;
  status: LessonStatus;
  vocabCount: number;
  lastScorePercent?: number;
  lastSessionFinished?: boolean;
  staleVocabCount: number;
  createdAt: string;
}

export interface CreateLessonRequest {
  title?: string;
  description?: string;
  level: Level;
  topicNames: string[];
  series?: string;
  source?: string;
  media?: Media;
  transcriptSource: TranscriptSource;
  link?: string;
  transcriptText?: string;
  terms?: string[];
}

export type VocabInput = Pick<VocabEntry, "term" | "partOfSpeech" | "meaning" | "exampleExtra" | "groupName"> &
  Partial<Pick<VocabEntry, "exampleFromLesson">>;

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

export type ReviewChoice = "MY_MISTAKES" | "EVERYTHING_STUDIED" | "THIS_WEEK" | "PICKED_LESSONS";

export type ReviewWordCounts = Record<Exclude<ReviewChoice, "PICKED_LESSONS">, number>;

export interface StartReviewRequest {
  choice: ReviewChoice;
  mode: QuizMode;
  lessonIds?: string[];
}

export interface ReviewWord extends VocabEntry {
  lessonTitle: string;
}

export interface ReviewRun extends QuizRun {
  vocab: ReviewWord[];
}

export interface UpdateLessonRequest {
  title?: string;
  description?: string;
  level?: Level;
  topicNames?: string[];
  series?: string;
  source?: string;
  media?: Media | null;
  summary?: string;
  grammar?: GrammarPoint[];
  tips?: string[];
}

export type CreateAttemptRequest = Pick<Attempt, "sessionId" | "questionId" | "userAnswer" | "correct">;

export interface GenerateQuizResponse {
  lesson: Lesson;
  generatedVocabIds: string[];
}

export interface SignedInPerson {
  id: string;
  name: string;
  canAddLessons: boolean;
}

export interface ApiError {
  message: string;
}

export interface Dashboard {
  streak: number;
  studiedLessons: number;
  learnedWords: number; // words whose latest 2 answers are right
  mistakeListSize: number;
  mistakeWords: MistakeWord[];
  continueLesson?: ContinueLesson;
  answersPerDay: DayAnswers[];
  totalAnswers: number;
}

export interface ContinueLesson extends LessonSummary {
  sessionId: string;
  answeredCount: number;
  questionCount: number;
}

export interface MistakeWord {
  vocabId: string;
  term: string;
}

export interface DayAnswers {
  date: string;
  answers: number;
}
