# Anyone with a Google account can join

Replaces [ADR 0006](0006-google-sign-in-invite-only.md), which let in only people on an invite list.

The invite list was there to protect the AI budget and keep strangers out. It also meant that nobody could try the app without asking first, and that a friend could not simply open a shared lesson. The two worries now have their own answers: spending has limits ([ADR 0009](0009-free-lessons-and-own-ai-key.md)), and lessons are private unless shared ([ADR 0007](0007-private-lessons-shared-by-link.md)). So the invite list is gone. The first sign-in with Google makes the account.

Google stays the only way to sign in: the app has no passwords to store, reset or leak.

**Considered:**
- Keeping the invite list: safest for the budget, but someone has to add every new person by hand.
- Email and password as well: more to build and to keep safe.

**Consequences:**
- People without a Google account cannot use Notebee.
- The app keeps data about people its makers do not know, so the sign-in page links to a privacy policy.
- The spending limits must work before the app is open to everyone, not after.
