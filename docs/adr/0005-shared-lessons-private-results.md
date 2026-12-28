# Lessons are shared; results are private

**Superseded by [ADR 0007](0007-private-lessons-shared-by-link.md).** Kept for the history.

When friends join, each person could have their own lessons, as the first idea assumed. Instead, Kim makes and reviews the lessons and friends study them: lessons are shared, while quiz runs, answers, scores, mistake lists and dashboards belong to each person. Most friends want ready lessons rather than finding and checking their own, others see only the lessons Kim has checked and shared, and only lesson owners spend money on AI calls.

Every lesson keeps an owner, so letting friends add their own lessons later (with a daily limit) is an addition, not a rebuild.

**Consequences:** non-owners see only the `READY` lessons their owner has shared; only the owner can change a lesson; editing a word affects everyone studying that lesson, so each learner's history follows the word, not the question.
