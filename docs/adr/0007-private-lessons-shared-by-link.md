# Lessons are private, and shared one by one by link

Replaces [ADR 0005](0005-shared-lessons-private-results.md), which had one person making lessons for a group of invited friends.

Anyone can now join Notebee and add lessons ([ADR 0008](0008-open-google-sign-up.md)), so a lesson can no longer be shown to everyone in the app. A new lesson is private: only its owner sees it. To share it, the owner turns on "Share by link" and sends the link to a friend, who signs in and studies the lesson. Only the owner can change it.

One part of ADR 0005 stays: results are private. Quiz runs, answers, scores, mistake lists and dashboards belong to each person, and nobody else sees them, not even the lesson's owner.

**Considered:**
- A public library that anyone can browse: strangers' lessons would need checking, and lessons are often made from other sites' texts.
- Inviting friends by email address: more to build, and the owner would have to know which Google account each friend uses. A link can be sent in any chat.

**Consequences:**
- Anyone who has the link and a Google account can open the lesson, so a friend can pass it on. The owner's answer to that is to turn sharing off, which stops the link at once for everyone. Turning it on again makes a new link.
- The server checks on every request that the person owns the lesson or opened it from a link that still works. Hiding a button is not enough.
- When sharing is turned off, a friend's answers are kept, not deleted, so the lesson can come back as it was. The full rule is in [screens.md](../screens.md), "Sharing".
- Editing a word affects everyone studying the lesson, so each learner's history follows the word, not the question.
