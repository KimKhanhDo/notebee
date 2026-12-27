# Glossary

The words the docs, the code and the screens use for the things in this app. Use these words, not the ones under _Avoid_. Names in `code` are what the same thing is called in `frontend/src/types.ts`.

## People

**Learner**:
Anyone signed in who studies lessons: reads, listens, takes quizzes, reviews. Every person is a learner.
_Avoid_: student, user (in user stories)

**Lesson owner**:
The person who added a lesson and may edit it. Only Kim for now.
_Avoid_: author, creator

**Admin**:
The person who keeps the invite list (and, later, makes invite links). Kim.
_Avoid_: owner (that is about one lesson)

**Invite list**:
The Google accounts Kim has let in. Nobody else can sign in.
_Avoid_: whitelist, allow list

## Lessons

**Lesson**:
One study item (podcast, video, listening or reading text) with its notes, transcript, media and question bank.

**Library**:
The lessons a learner can study but does not own. In the first version there is only Kim, so it is empty; once friends join, it holds the lessons their owners have shared with "Share with friends".
_Avoid_: shared lessons, catalogue

**Lesson status** (`LessonStatus`):
Where a lesson is in being made. **GENERATING_QUIZ**: the first question bank is being made, straight after the notes. **FAILED**: making the first question bank failed; notes are kept and the owner can try again. **READY**: the question bank exists and the quiz can be taken; a `READY` lesson never goes back.

**Lesson link**:
The address of a lesson's page (for example a BBC Learning English episode), from which the app reads the transcript and fills in the lesson info.
_Avoid_: URL import

**Notes**:
What AI call 1 makes for a lesson: description, summary, grouped vocabulary, grammar, study tips and transcript segments.

**Description**:
One short English sentence (at most 150 characters, often a question) shown on the lesson card. The full summary is on the lesson page.
_Avoid_: tagline, subtitle

**Dialogue / reading**:
The two lesson shapes. A dialogue's segments have a speaker; a reading's do not. Worked out from the segments, not stored.

**Segment** (`TranscriptSegment`):
One part of a transcript: a speaker turn in a dialogue, a paragraph in a reading.

**Source**:
Where a lesson comes from: a name ("BBC Learning English") or a link to the original page.
_Avoid_: source URL

**Vocab entry** (`VocabEntry`):
One word or phrase of a lesson, with its meaning, word type, group and examples.
_Avoid_: term (that is the field holding the word itself)

**Word type** (`partOfSpeech`):
What kind of word a vocab entry is, from a fixed list: Noun, Verb, Adjective, Adverb, Noun phrase, Verb phrase, Phrasal verb, Idiom, Expression. Shown in English everywhere, also inside Vietnamese hints.
_Avoid_: part of speech in the UI (it stays the field name)

**From source** (`fromSource`):
A vocab entry listed in the source itself, for example the Vocabulary section of a BBC PDF. Always kept.

**Native language**:
The learner's own language, used for meanings, hints and tips. Only Vietnamese.

## Quizzes

**Question bank**:
The questions stored for a lesson, made once by AI call 2. Every quiz run draws from it.

**Stale**:
A question whose word was edited after the question was made. Hidden from quizzes until new questions are made.

**Kind of questions** (`QuizMode`):
What a quiz run asks: **Multiple choice** (tap an option), **Fill-in** (type the answer) or **Mixed**. Chosen at the start of a run and changeable at any time.
_Avoid_: mode, quiz type (a question type is something else)

**Question type** (`QuestionType`):
One of the 8 ways a question asks about a word, for example `FILL_TYPING` or `EN_TO_NATIVE`.

**Quiz run** (`QuizSession`, `sessionId`):
One pass through a set of questions drawn for a lesson or for a review. Starting, restarting or changing the kind of questions starts a new run.
_Avoid_: session (outside the code), attempt (that is one answer)

**Attempt** (`Attempt`):
The stored result of one answer, with its word, question type and quiz run.
_Avoid_: response, try

**Last score**:
The percentage of right answers in the lesson's most recent quiz run.

**Letter boxes**:
The faded `_ _ _` in an empty fill-in answer box, one `_` per letter.

## Progress

**Mistake list**:
A learner's words to review. A word joins when the learner answers it wrong, and leaves after 2 right answers in a row.
_Avoid_: wrong words, weak words

**Review**:
A 30-question quiz run across lessons, on what the learner chooses: my mistakes, everything I've studied, this week's lessons, or picked lessons. Mistakes come first, then the words not seen for the longest time.
_Avoid_: mistake review (that is one choice in it), "Review mistakes" for the S4 button that lists the current run's wrong answers ("Show mistakes")

**Learned word**:
A word whose latest 2 answers by that learner are right. Each word is, for each learner, not studied, learning, on the mistake list, or learned.

**Learning word**:
A word the learner has answered but that is neither on their mistake list nor learned: so far only right answers, but not yet 2 in a row (for example, answered right once).

**Studied lesson**:
A lesson in which the learner has finished at least one quiz run. A review does not count.

**Study day**:
A day, by the learner's own clock, on which they finish at least one quiz run, of a lesson quiz or a review: every question of the run answered, right or wrong. A run counts on the day of its last answer, so a run started yesterday and finished today counts today.

**Streak**:
The number of study days in a row, ending today (or yesterday, until today's first finished run). Missing a whole day sets it back to 0.

**Dashboard**:
The home page: a learner's streak, studied lessons, learned words, mistake list, lesson in progress and answers this week.
