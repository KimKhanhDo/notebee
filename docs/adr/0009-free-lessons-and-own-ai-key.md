# Free lessons with a limit, then the learner's own AI key

Making a lesson costs money, because it calls an AI. Studying one costs nothing, because the questions are stored ([ADR 0002](0002-stored-question-bank.md)). With open sign-up, the app cannot pay for unlimited lessons, but a new learner should be able to try it without setting anything up.

So the app pays for a small amount: 2 new lessons a day for each learner, new questions after edits up to 10 times a day, and about 20 US dollars a month for the whole app. A learner who wants more pastes their own AI key in Settings and pays the AI company directly.

Every AI call goes through one part of the backend, the **AI gateway**. It chooses the key (the learner's own, or the app's), checks the limits, and talks to the AI service. Claude is the first service. OpenAI, then Gemini, may follow.

**Considered:**
- Own key only: costs the app nothing, but most learners do not have a key and would leave.
- Paid plans: payments, refunds and support are too much for this project.
- No key at all, with the learner copying a prompt into an AI chat and pasting the answer back: free, but it is the slow routine Notebee is meant to replace.

**Consequences:**
- The app holds other people's keys. A key is stored encrypted, never sent back to the browser in full, never written to logs, and used only for its owner's lessons.
- When the monthly budget is used up, free lessons stop for everyone until the next month. Studying, quizzes and reviews keep working.
- The rest of the backend never calls an AI service directly, so adding one means changing only the gateway.
