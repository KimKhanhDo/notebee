# Styling moves to Tailwind, with the same look

The prototype is styled with hand-written CSS. Before new screens are added, the styling moves to Tailwind, where a component's styles are written as short class names next to its markup. The colours, sizes and fonts are kept in one place as the design's own values, and the lint rules and formatter can check how the classes are used.

The look does not change. Notebee's notebook design is finished and approved, so this is a change to the code only.

**Considered:**
- Keeping the hand-written CSS: no work now, but every new screen adds more styles that are kept apart from the components using them.
- A ready-made component library: quick to start, but its look would have to be fought to get the notebook design back.

**Consequences:**
- After each step, the screens it touched are opened and looked at. A few pixels of difference are fine. Tests that compared pictures of every screen were built and removed again on 29/12/2026: they took 11 minutes for each pull request, to find differences nobody would notice.
- The move is made one screen at a time, so for a while both ways of styling exist side by side. New screens use Tailwind only.
- Some of the notebook design, such as the ruled paper, may still need a little hand-written CSS.
