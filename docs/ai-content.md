# AI content

The rules here are agreed. What can only be learned by trying real pages, such as how to find the transcript on each site, is added when the AI calls are built.

What the AI makes, the rules its content follows, how a lesson page or a PDF is read, and the automatic checks on everything the AI returns. Read [product.md](product.md) first. The words used here are in [glossary.md](glossary.md).

The AI only makes content as JSON, the app draws the screens ([ADR 0001](adr/0001-ai-makes-content-only.md)), and it is called only from the backend, so no AI key ever reaches the browser. Its output is forced into a fixed JSON shape.

## 1. The two AI calls

| Call | When | Makes |
|---|---|---|
| **AI call 1: notes** | "Create lesson" on S2 | From a lesson page's text, a pasted transcript or a PDF's text: description (unless the owner wrote one), summary, grouped vocabulary, grammar, study tips, transcript segments. From a lesson page it also fills in the title, series, source and media link left empty, and suggests topics from the owner's existing ones. From a word list: meanings and examples for each word. |
| **AI call 2: questions** | Straight after AI call 1; "Create quiz" after a failure; "Done" and "Try again" on S3 | Questions for each word that has none, or only stale ones: 1 question per question type per word. |

The questions are made straight after the notes, and the owner fixes words afterwards; only edited or new words get new questions ([ADR 0003](adr/0003-two-ai-calls.md)). They are made once and stored as the question bank ([ADR 0002](adr/0002-stored-question-bank.md)). Start with 1 question per type per word; after measuring time and cost on a real lesson, consider 2.

Later a third use comes: the AI helper on the lesson page ([product.md](product.md), "Later").

## 2. Content rules

**Language:** all English the AI writes uses Australian spelling and no em dashes. Text taken from the source (the transcript and the example from the lesson) keeps the source's own spelling, for example "color" on an American page. When a typed answer can be spelt both ways, both count as right (`acceptedAnswers`). Meanings, study tips and grammar explanations are in Vietnamese. Each `prompt` field contains no Vietnamese.

**Description (AI call 1):** one English sentence that makes the learner curious about the lesson, often a question (for example "Could mixing younger and older generations together help us stay more healthy?"). At most 150 characters. Skipped when the owner already wrote one. It is written fresh because a source's own tagline is not in the PDF text.

**Summary and transcript (AI call 1):** plain text, with no `**` markers. The app works out which words are bold from the word list, so bold words follow later edits. (`CONTEXT_MEANING` prompts still mark their word with `**`.)

**Which words (AI call 1):** every word or phrase in the text at intermediate level (B1) or above, so the learner meets as many new words as possible.
- Phrasal verbs, idioms and set phrases count as one word, for example "fill a void".
- Names of people, places and organisations are left out, and so are easy words such as "garden".
- Without an own AI key, a lesson gets at most 50 words. When the text has more, the words the source itself lists come first, then the most useful ones. With an own key the limit is 500.
- A word list the owner typed is used as it is, easy words included.
- The AI's idea of "intermediate" is not always right. The owner deletes a word they already know in edit mode.

**Vocabulary (AI call 1):** words grouped by theme. Every word listed in the source's own Vocabulary section is kept and marked `fromSource`, so no key word is lost and the source's words are told apart from those the AI adds. Each word has a meaning, a part of speech from the fixed `PartOfSpeech` list, and an extra example; with a transcript it also has the sentence from the lesson.

**Study tips (AI call 1):** in Vietnamese, each about this lesson's words or grammar: words that are easy to confuse (ethereal / eternal), usage and register (when a phrase sounds casual or formal), collocations, word families, other forms of a phrase, grammar traps (where a pronoun goes in a phrasal verb). No general study advice, such as covering the meaning column, re-reading a paragraph or writing your own sentence.

**Questions (AI call 2):** everything the learner reads in a question is English except the meaning shown in `NATIVE_TO_EN_*` questions (`nativePrompt`) and the meaning options of `EN_TO_NATIVE` and `CONTEXT_MEANING`. An `MCQ_SITUATION` question describes its situation in English in `prompt`, without using the word, and ends with "What would you say?".

**A different situation each time (AI call 2):** a word has one question of each type, and every one that has a sentence puts the word in a new situation, none of them taken from the lesson. The learner then remembers the word, not one sentence. For example, "run late" is about a train in one question, a meeting in another and a concert in a third.

**Wrong options (AI call 2):** each one is a mistake a Vietnamese learner could really make, and only one option is right.
- Good: "I'm running lately, so start without me." ("late" and "lately" are easy to confuse).
- Bad: "Please run late the dishwasher." (nobody would choose it, so the question tests nothing).
- When the options are words, they are the same kind of word as the answer. Words from the lesson that are easy to confuse with it come first; other real English words fill the gaps.
- An option that could also be right is not allowed, even when it is less natural than the answer.

## 3. Reading a lesson page

From a lesson link (the main way to add a lesson):
1. The backend downloads the page. It does not run a browser or sign in, so a page that needs either cannot be read.
2. On a BBC Learning English page, the transcript is in the page itself or in the PDF linked from it, and the audio is an mp3 linked from it. When there is a PDF, it is read as below.
3. AI call 1 receives the page's text and returns the notes and the lesson info (title, description, series, source, media link, topic suggestions).
4. A page with no transcript in it, or that cannot be downloaded, returns an error; S2 then asks for the transcript or a PDF.

Start with BBC Learning English, the source Kim uses most; other pages are tried the same way. Each new source can need its own rules for finding the transcript and the media, found by trying real pages when the AI calls are built.

## 4. PDF handling

Observed in 2 BBC sample PDFs ("Learning from different generations", 6 Minute English, and "Why can we see faces everywhere?", The Reading Room):
- Both are text PDFs; the text can be extracted.
- **Repeated noise:** footers ("©British Broadcasting Corporation 2026", "Page 1 of 6"), the "BBC LEARNING ENGLISH" header, the line "This is not a word-for-word transcript."
- **Dialogue:** the speaker name is on its own line, the speech on the following lines. The quiz question is part of the dialogue.
- **Reading:** paragraphs are numbered 1, 2, 3... with no speakers. Questions, Vocabulary and Answers sections follow.
- Both have a **Vocabulary** section at the end with English definitions.

Processing:
1. The backend extracts the raw text from the PDF.
2. AI call 1 receives the raw text and returns: transcript segments (noise removed, the source's own questions and answers removed), the source word list (`fromSource`), and the other note sections.
3. Check: each segment's text must appear in the raw text, so the AI cannot rewrite the lesson.
4. Scanned PDF (no text) or failed extraction: ask the owner to paste the transcript.

## 5. Automatic checks

Run on everything the AI returns. Prototype: `frontend/scripts/check-mocks.mjs` and the checks in `frontend/scripts/mock-checks/`, which run on the mock data today and move to the backend when the AI calls are built.

**Notes**
- Each transcript segment's text (whitespace normalised) must appear in the source text (the page, the PDF or the pasted text). The AI must not edit the speech.
- Every word in the source Vocabulary section must be in the word list with `fromSource: true`.
- Every word has a meaning and an extra example; with a transcript it also has a lesson example that appears (approximately) in the transcript.
- The word list has at most 50 words, or 500 with an own AI key.
- No text is longer than its limit in [api-contract.md](api-contract.md), "Editing", and there are at most 50 grammar points and 50 study tips, so the owner can always save the lesson again.
- The description, when present, is at most 150 characters, in English, with no Vietnamese, American spelling or em dash.

**Questions**
- The answer does not appear elsewhere in the prompt.
- Multiple-choice questions have exactly 4 options including the answer; when the options are words, all of them are real English words or phrases.
- `prompt` (the English part) contains no Vietnamese.
- The prompt does not repeat a lesson example.
- No two questions about the same word use the same sentence.
- Common American spellings (color, catalog...) are flagged.

A failing question is dropped and made again on its own, once. If the new one fails too, the word goes without that question type; its other questions are enough to study it.

These checks cannot tell whether a wrong option is believable, or whether a second option is also right. No second AI call looks for this. Kim reads the questions of a few real lessons when the AI calls are built; if such mistakes are common, a second look is considered then.
