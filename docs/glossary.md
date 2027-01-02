# Glossary

Notebee has its own small vocabulary: a "quiz run", a "mistake list", a "stale" question. This page says what each word means, so that the docs, the code, the tests and the screens all use the same word for the same thing.

How to use it:
- When you write about one of these things, use the word in **bold**. The words under _Avoid_ mean something else here, or are too vague.
- A name in `code` is what the same thing is called in the code (`frontend/src/types/`).
- If you need a word that is not here, you may be inventing a new idea. Check with Kim before you use it.

## People

**Learner** (`User` on the server, table `users`):
Anyone who is signed in. A learner reads lessons, listens, takes quizzes and reviews. Every person in the app is a learner.
_Avoid_: student, user (in user stories)

**Lesson owner**:
The learner who added a lesson. Only the owner can edit it or share it. Every learner owns the lessons they add.
_Avoid_: author, creator

**Friend**:
A learner who opened a lesson someone else shared with them. They can study it but not change it.
_Avoid_: guest, viewer

## Lessons

**Lesson**:
One thing to study, such as a podcast episode, a video, a listening exercise or a reading text, together with its notes, transcript, media and question bank.

**Lesson link**:
The address of the web page a lesson comes from, for example a BBC Learning English episode. The app reads the page to get the transcript and to fill in the lesson info.
_Avoid_: URL import

**Lesson info**:
The facts about a lesson that help file and find it: title, description, level, topics, series, source and media link.

**Description**:
One short English sentence (150 characters at most, often a question) shown under the title in the lesson list. Example: "Why do we see faces in clouds, houses and even a slice of toast?"
_Avoid_: tagline, subtitle

**Source**:
Where a lesson comes from: a name ("BBC Learning English") or a link to the original page.
_Avoid_: source URL

**Notes**:
What the AI writes about a lesson: the description, an English summary, the vocabulary in groups, grammar points, study tips, and the transcript split into parts.

**Segment** (`TranscriptSegment`):
One part of a transcript: one speaker's turn in a dialogue, or one paragraph in a reading.

**Dialogue / reading**:
The two shapes a lesson can have. In a dialogue each segment has a speaker; in a reading none has. The app works this out from the segments; it is not saved.

**Vocab entry** (`VocabEntry`):
One word or phrase from a lesson, with its meaning, word type, group and examples. Example: "fill a void", Verb phrase, "lấp khoảng trống".
_Avoid_: term (in the code, `term` is the field that holds the word itself)

**Word type** (`partOfSpeech`):
What kind of word a vocab entry is, from a fixed list: Noun, Verb, Adjective, Adverb, Noun phrase, Verb phrase, Phrasal verb, Idiom, Expression. Always shown in English, even inside Vietnamese hints, as in an English-English dictionary.
_Avoid_: part of speech on screen (it stays the field name in the code)

**From source** (`fromSource`):
A vocab entry that the source itself lists, for example in the Vocabulary box of a BBC PDF. The AI always keeps these words.

**Lesson status** (`LessonStatus`):
How far a new lesson has got.
- **GENERATING_QUIZ**: the notes are done and the first question bank is being made.
- **FAILED**: making the first question bank failed. The notes are kept, and the owner can try again.
- **READY**: the question bank exists and the quiz can be taken. A lesson never leaves `READY`.

**Native language**:
The learner's own language, used for meanings, hints, grammar explanations and study tips. Only Vietnamese for now.

## Sharing

**Private lesson**:
A lesson only its owner can see. Every new lesson starts private.

**Shared lesson**:
A lesson whose owner has turned on sharing, so it has a share link.

**Share link**:
The link an owner sends to a friend. Anyone with a Google account who opens it can study the lesson. When the owner turns sharing off, the link stops working at once; turning sharing on again makes a new link, and the old one never works again.

**Sharing turned off**:
What a friend keeps when an owner stops sharing a lesson. The rule: what already happened stays; what invites them to study the lesson again goes. The lesson leaves their lesson list, mistake list, reviews and "Continue". Their streak, chart, studied lessons and learned words stay as they were, and their answers are kept, so the lesson comes back as it was if they open a new share link.
_Avoid_: invite link (there are no invites)

**Deleted lesson**:
A lesson its owner has deleted for good. It disappears for the owner and for every friend, and cannot come back. What each of them keeps follows the same rule as "Sharing turned off": their streak, chart, studied lessons and learned words stay.

**Shared with me**:
The lessons other people shared with a learner, which they have opened from a share link. The lesson list can show only these, or only the learner's own ("Mine").
_Avoid_: library

## Paying for the AI

**Free lessons**:
The new lessons a learner can add each day on the app's own AI account, at no cost to them: 2 a day, each with up to 50,000 characters of text or a list of 50 words.
_Avoid_: credits, tokens

**Daily limit**:
The most free AI work one learner can use in a day: 2 new lessons, and new questions after editing words up to 10 times. A lesson that fails or is cancelled is not counted as one of the 2, but the AI starts on 10 lessons a day at most. "Create quiz" after a failed quiz works 10 times a day at most. A learner who reaches a limit can add their own AI key or come back the next day. Studying never has a limit.

**Own AI key**:
A learner's own key for an AI service (Claude for now), pasted in Settings. With it they have no daily limit, can make lessons up to 10 times as long, and pay the AI company for what they use. The app keeps it encrypted and uses it only for that learner's own lessons.
_Avoid_: API token, BYOK (fine in technical docs, not on screen)

## Quizzes

**Question bank**:
All the questions stored for one lesson. The AI makes them once; every quiz draws from them, with no AI call.

**Stale**:
A question whose word was edited after the question was made. It is hidden from quizzes until the word gets new questions.

**Kind of questions** (`QuizMode`):
How a quiz asks: **Multiple choice** (tap one option), **Fill-in** (type the answer) or **Mixed** (both). The learner picks it at the start and can change it at any time.
_Avoid_: mode, quiz type (a question type is something else)

**Question type** (`QuestionType`):
One of the 8 ways a question can ask about a word, for example "Fill the gap: type it" (`FILL_TYPING`) or "Word to meaning" (`EN_TO_NATIVE`). The list is in [screens.md](screens.md), "Kinds of questions".

**Quiz run** (`QuizSession`, `sessionId`):
One pass through a set of questions, for one lesson or for a review. Starting, restarting or changing the kind of questions starts a new run.
_Avoid_: session (outside the code), attempt (that is one answer)

**Attempt** (`Attempt`):
One answer, as it is saved: which word, which question type, which quiz run, and whether it was right.
_Avoid_: response, try

**Last score**:
The share of right answers, as a percentage, among the questions answered so far in the learner's latest quiz run on a lesson.

**Letter boxes**:
The faded `_ _ _` in an empty typing box, one `_` for each letter, so the learner knows how long the answer is.

## Progress

**Mistake list**:
A learner's words to practise again. A word joins the list when the learner answers it wrong, and leaves after 2 right answers in a row.
_Avoid_: wrong words, weak words

**Review**:
A 30-question quiz run that mixes words from many lessons. The learner chooses what to review: my mistakes, everything I've studied, this week's lessons, or lessons they pick. Mistakes come first, then the words not seen for the longest time.
_Avoid_: mistake review (that is one choice inside it). On the quiz screen, the button that lists the current run's wrong answers is "Show mistakes", not "Review mistakes".

**Learned word**:
A word the learner has got right on 2 different days, at least once by typing it, with no wrong answer since. For example, "run late" chosen correctly on Monday and typed correctly on Thursday. Two right answers on the same day are not enough, and neither are choice questions alone, because a choice can be a lucky guess. A wrong answer puts the word back on the mistake list, and the count starts again. A word its owner deletes stays learned. For each learner, every word is one of: not studied, learning, on the mistake list, or learned.

**Learning word**:
A word the learner has answered, but that is neither on their mistake list nor learned yet. For example, a word answered right once, or many times but never by typing.

**Studied lesson**:
A lesson in which the learner has finished at least one quiz run. A review does not count.

**Study day**:
A day, by the learner's own clock, on which they finish at least one quiz run (a lesson quiz or a review): every question answered, right or wrong. A run counts on the day of its last answer, so a run started yesterday and finished today counts for today.

**Streak**:
How many study days in a row the learner has, up to today (or up to yesterday, until today's first finished run). Missing a whole day sets it back to 0.

**Dashboard**:
The home page: the learner's streak, studied lessons, learned words, mistake list, the lesson in progress, and how many questions they answered each day this week.
