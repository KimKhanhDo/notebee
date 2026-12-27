// Data contract between frontend and backend (docs/api-contract.md section 1).
// Field names are in English and neutral about the native language.

// ---------- Basic types ----------

// A new lesson is GENERATING_QUIZ straight after its notes are made, then READY or FAILED.
export type LessonStatus = "GENERATING_QUIZ" | "READY" | "FAILED";
export type Level = "EASY" | "MEDIUM" | "HARD";
// LINK: read from the lesson page (and its PDF on a BBC page); the others are the S2 "Other ways".
export type TranscriptSource = "LINK" | "PASTE" | "PDF" | "NONE";
export type LanguageCode = "vi"; // add "zh", "ko"... later

// Fixed list (the word type). The frontend shows each value as an English label,
// e.g. PHRASAL_VERB -> "Phrasal verb".
export type PartOfSpeech =
  "NOUN" | "VERB" | "ADJECTIVE" | "ADVERB" | "NOUN_PHRASE" | "VERB_PHRASE" | "PHRASAL_VERB" | "IDIOM" | "EXPRESSION";

// ---------- Lesson ----------

export interface Media {
  type: "YOUTUBE" | "AUDIO";
  url: string;
}

export interface Topic {
  id: string;
  name: string; // unique, case-insensitive
}

export interface Lesson {
  id: string;
  title: string;
  description?: string; // one short English sentence for the S1 card
  level: Level; // chosen by the learner
  topics: Topic[]; // 0-5
  series?: string;
  source?: string; // a name ("BBC Learning English") or a link to the original page
  media?: Media;
  nativeLanguage: LanguageCode;
  status: LessonStatus;
  transcriptSource: TranscriptSource;
  transcript: TranscriptSegment[]; // empty when NONE
  summary?: string; // plain text (S3 bolds the vocabulary itself); absent when NONE
  vocab: VocabEntry[];
  grammar: GrammarPoint[];
  tips: string[]; // study tips, written in nativeLanguage
  createdAt: string; // ISO 8601
  updatedAt: string;
  staleVocabIds: string[]; // words whose questions are stale or missing; worked out by the server on every response, not stored
  canEdit: boolean; // the signed-in person is the lesson owner; worked out by the server on every response, not stored
}

export interface TranscriptSegment {
  order: number;
  speaker?: string; // present for dialogue, absent for reading
  text: string; // plain text (S3 bolds the vocabulary itself)
}

export interface VocabEntry {
  id: string;
  term: string;
  partOfSpeech: PartOfSpeech;
  meaning: string; // in nativeLanguage
  exampleFromLesson?: string; // absent when NONE
  exampleExtra: string;
  groupName: string;
  fromSource: boolean; // listed in the source's Vocabulary section
  order: number;
  createdAt: string;
  updatedAt: string; // later than a question's createdAt => that question is stale
}

export interface GrammarPoint {
  structure: string;
  usage: string; // explained in nativeLanguage
  example: string;
}

// ---------- Quiz ----------

// The kind of questions chosen at quiz start (screens.md, "Kinds of questions").
export type QuizMode = "MULTIPLE_CHOICE" | "FILL_IN" | "MIXED";

export type QuestionType =
  | "FILL_TYPING" // type the word into the blank
  | "NATIVE_TO_EN_TYPING" // native meaning + English sentence with a blank, type the word
  | "MCQ_FILL" // sentence with a blank, choose 1 of 4 words
  | "MCQ_SITUATION" // a situation described in English, choose the most natural English sentence
  | "MCQ_CORRECT_USAGE" // choose the sentence that uses the word correctly
  | "EN_TO_NATIVE" // English word, choose the native meaning
  | "NATIVE_TO_EN_CHOICE" // native meaning + sentence with a blank, choose the word
  | "CONTEXT_MEANING"; // sentence with a bold word, choose its meaning in context

export interface Question {
  id: string;
  vocabId: string;
  type: QuestionType;
  nativePrompt?: string; // the meaning in the native language; NATIVE_TO_EN_* only
  prompt: string; // English; the blank is "___"
  options?: string[]; // exactly 4 for multiple-choice types
  answer: string; // the exact form that fits the blank
  acceptedAnswers?: string[];
  stale: boolean; // the word was edited after this question was generated; hidden from quizzes
  createdAt: string;
}

export interface Attempt {
  id: string;
  userId: string;
  sessionId: string; // the QuizSession (quiz run) this answer belongs to
  questionId: string;
  vocabId: string; // copied from the question by the server, so the history follows the word
  questionType: QuestionType; // copied from the question by the server
  userAnswer: string;
  correct: boolean;
  answeredAt: string;
}

// One quiz run. Created when the learner starts a quiz, so the server knows how many
// questions the run has and can tell when every one is answered (the S1 "Completed" tag).
export interface QuizSession {
  id: string;
  userId: string;
  lessonId?: string; // absent for a review, which belongs to no lesson
  mode: QuizMode;
  questionCount: number; // questions drawn for this run
  questionIds: string[]; // the run's questions, in order, so the run can be continued ("Continue" on S5)
  startedAt: string;
}

// ---------- API DTOs (docs/api-contract.md section 2) ----------

// GET /api/lessons - lesson cards on S1
export interface LessonSummary {
  id: string;
  title: string;
  description?: string;
  level: Level;
  topics: Topic[];
  series?: string;
  status: LessonStatus;
  vocabCount: number;
  lastScorePercent?: number; // % correct in the latest session; absent if never taken
  lastSessionFinished?: boolean; // every question of the latest session is answered; absent if never taken
  staleVocabCount: number; // words with stale or missing questions
  createdAt: string;
}

// POST /api/lessons - S2 form (with a PDF the request is multipart and the file is sent separately).
// With a LINK, every lesson info field left out is filled in from the page; anything sent is kept.
export interface CreateLessonRequest {
  title?: string; // required unless LINK
  description?: string; // optional; the AI writes one when absent
  level: Level; // always the owner's choice, never read from the page
  topicNames: string[]; // the backend reuses existing topics or creates new ones; empty with a LINK: suggested from the owner's existing topics
  series?: string;
  source?: string; // a name ("BBC Learning English") or a link to the original page
  media?: Media;
  transcriptSource: TranscriptSource;
  link?: string; // when LINK: the lesson page; also the source when no source is sent
  transcriptText?: string; // when PASTE
  terms?: string[]; // when NONE: the learner's own word list
}

// POST /api/lessons/{id}/vocab and PATCH /api/vocab/{id}
export type VocabInput = Pick<VocabEntry, "term" | "partOfSpeech" | "meaning" | "exampleExtra" | "groupName"> &
  Partial<Pick<VocabEntry, "exampleFromLesson">>;

// POST /api/lessons/{id}/quiz - start a quiz run: draws the questions and stores the run
export interface StartQuizRequest {
  mode: QuizMode;
}

export interface QuizRun {
  sessionId: string; // send with every answer (CreateAttemptRequest)
  questions: Question[];
}

// GET /api/quiz-sessions/{id}: a lesson quiz run to go on with ("Continue" on S5): its questions in
// order, its kind and the answers given so far, each question's latest one.
export type RunAnswer = Pick<Attempt, "questionId" | "userAnswer" | "correct">;

export interface ResumedQuizRun extends QuizRun {
  lessonId: string;
  mode: QuizMode;
  answers: RunAnswer[];
}

// What a review (S6) is on (screens.md, "S6 - Review").
export type ReviewChoice = "MY_MISTAKES" | "EVERYTHING_STUDIED" | "THIS_WEEK" | "PICKED_LESSONS";

// GET /api/review/word-counts: how many words each choice holds for the signed-in learner.
// Only words with a fresh question count. "Pick lessons" adds up the ticked lessons' words
// instead (vocabCount - staleVocabCount).
export type ReviewWordCounts = Record<Exclude<ReviewChoice, "PICKED_LESSONS">, number>;

// POST /api/review - start a review run of up to 30 questions across lessons
export interface StartReviewRequest {
  choice: ReviewChoice;
  mode: QuizMode;
  lessonIds?: string[]; // PICKED_LESSONS only: the ticked lessons
}

// A word in a review run, with the name of its lesson (shown on S6 question cards and in "Words to study again").
export interface ReviewWord extends VocabEntry {
  lessonTitle: string;
}

// The run's words come with it, since they belong to many lessons (hints, examples, the end-of-quiz list).
export interface ReviewRun extends QuizRun {
  vocab: ReviewWord[];
}

// PATCH /api/lessons/{id} - S3 edit mode. Only the fields sent change. An empty string clears
// description, series, source or summary; media: null removes the media. grammar and tips
// replace the whole list.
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

// POST /api/attempts: the server adds id, userId and answeredAt.
export type CreateAttemptRequest = Pick<Attempt, "sessionId" | "questionId" | "userAnswer" | "correct">;

// POST /api/lessons/{id}/quiz/generate
export interface GenerateQuizResponse {
  lesson: Lesson;
  generatedVocabIds: string[];
}

// GET /api/me: the signed-in person. Someone not on the invite list gets 403.
export interface SignedInPerson {
  id: string;
  name: string;
  canAddLessons: boolean; // a lesson owner (only Kim for now)
}

export interface ApiError {
  message: string;
}

// GET /api/dashboard?timeZone=Australia/Sydney: the signed-in learner's own progress (S5).
// Days follow the learner's clock, so the request names their IANA time zone.
export interface Dashboard {
  streak: number; // study days in a row, ending today (or yesterday until today's first finished quiz run)
  studiedLessons: number; // lessons with at least one finished quiz run; reviews do not count
  learnedWords: number; // words whose latest 2 answers are right
  mistakeListSize: number; // words on the mistake list a review can ask, as S6 "My mistakes" counts them
  mistakeWords: MistakeWord[]; // up to 5 words of that list, the most recently answered wrong first
  continueLesson?: ContinueLesson; // the lesson with the most recent unfinished quiz run; absent when none
  answersPerDay: DayAnswers[]; // the last 7 days, oldest first, today last
  totalAnswers: number; // every answer the learner has ever given: 0 for a new learner
}

// The lesson to continue, with how far its unfinished quiz run has got.
export interface ContinueLesson extends LessonSummary {
  sessionId: string; // that run, for GET /api/quiz-sessions/{id}
  answeredCount: number; // questions of that run answered, each counted once
  questionCount: number; // questions in that run
}

export interface MistakeWord {
  vocabId: string;
  term: string;
}

export interface DayAnswers {
  date: string; // YYYY-MM-DD by the learner's clock
  answers: number;
}
