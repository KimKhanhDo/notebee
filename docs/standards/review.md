# What a code review looks for

Every change is reviewed twice against this list: by the `code-reviewer` agent before the push, and by the `Code review` check on GitHub before the merge. The change is measured against the docs and the code around it, not against anyone's memory.

## Report

Only what must be fixed before merging:

- **A bug.** Say which input or action goes wrong, and how.
- **A security hole**, or private data that could leak: a key, an email address, one learner's answers shown to another.
- **Behaviour that goes against a doc** in `docs/`, or a doc that the change made untrue.
- **A broken rule** from the [standards](general.md) of the side that changed.
- **A gap in the tests:** a change in behaviour without a test, a test made weaker, or code that only exists to satisfy a test.
- **Untidy code that the change adds**, measured against "Code" and "Comments" in the [general standards](general.md):
  - a file, function or component that does several jobs;
  - the same code or the same rule in two places;
  - a rule inside a component, instead of in a plain function;
  - a comment that is not needed.
- **Work the piece did not ask for**, when it makes the change harder to review or riskier.

## Leave out

- Taste, and ideas that would only be nicer.
- Problems that were there before the change, untidy code included. The plan of a piece deals with those.
- Anything the automatic checks cover: formatting, lint, types, tests, build.

## Before reporting a finding

Follow it through the code: name the line, the case that goes wrong and what happens then. For untidy code, name the rule it breaks and the lines that break it. Drop a finding that cannot be shown this way. Finding nothing is a good result.

## How to write a finding

Kim reads these too, so someone who has not seen the code must understand the first two lines. One finding, one comment, in this shape:

```md
**The reminder stops after the context is compacted.**

**When:** Claude is reminded at 70%, the context shrinks to 15%, then fills up again. No reminder comes at 50%.

**Fix:** forget the last reminder once the context is under 50%, and test it.

<details><summary>Proof</summary>

`context-check.mjs:28` only ever raises the saved step. Nothing clears it.

</details>
```

- **Title:** one sentence on what goes wrong, not on which function is at fault.
- **When:** one real example, in the order things happen. For untidy code, write **Where:** instead, with the file and what is in it. Several needless comments are one finding.
- **Fix:** what must be true afterwards, in one sentence.
- **Proof:** names of functions, lines and docs go here, folded away. At most 60 words.
- Everything above the proof is at most 60 words. Short sentences, everyday words, one idea each.

**The summary** of a review is one or two sentences: the most important thing still to fix, or, when nothing is, what was unusual. Do not list what was read, and do not say "nothing to fix" again.

**A reply** to a finding is one or two sentences: "Fixed: ..." with what is different now, or "Not a problem: ..." with the reason.
