# Two AI calls: notes first, then questions straight away

One AI call could make the notes and the questions together. Instead there are two: AI call 1 makes the notes, then AI call 2 makes the questions for the words in those notes. Keeping them apart means a word can get new questions on its own: when the lesson owner fixes a word, only that word's questions are made again, in one small call, and the rest of the question bank stays. It also makes the "no transcript" case work: a word list is enough for a quiz.

At first the owner had to review the words in a `DRAFT` step before pressing "Create quiz", so no question tested a wrong word. That step was dropped on 02/12/2026: Kim adds lessons by pasting a link and wants the lesson ready at once, and fixing a word afterwards already only re-makes that word's questions. The cost is a few extra questions made for words that get fixed.

**Consequences:** a new lesson goes straight to `GENERATING_QUIZ`, then `READY` or `FAILED`; a lesson can be studied before anyone has checked it, but only by its owner: it reaches a friend only when the owner shares its link ([ADR 0007](0007-private-lessons-shared-by-link.md)).
