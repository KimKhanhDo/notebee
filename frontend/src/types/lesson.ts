export type LessonStatus = "GENERATING_QUIZ" | "READY" | "FAILED";
export type Level = "EASY" | "MEDIUM" | "HARD";
export type TranscriptSource = "LINK" | "PASTE" | "PDF" | "NONE";
export type LanguageCode = "vi";
export type Whose = "MINE" | "SHARED_WITH_ME";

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
  link?: string; // the page the lesson was made from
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
  shareToken?: string;
  sharedBy?: string; // the owner's first name, on someone else's lesson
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
  sharingOn: boolean;
  sharedBy?: string;
  createdAt: string;
}

export interface LessonList {
  lessons: LessonSummary[];
  total: number; // on all pages together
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

export type VocabInput = Pick<VocabEntry, "term" | "partOfSpeech" | "meaning" | "exampleExtra" | "groupName"> &
  Partial<Pick<VocabEntry, "exampleFromLesson">>;

export interface GenerateQuizResponse {
  lesson: Lesson;
  generatedVocabIds: string[];
}
