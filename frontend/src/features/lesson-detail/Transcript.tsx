// The transcript on ruled paper, in its own scroll box. A dialogue shows the speaker of each part; a
// reading shows paragraph numbers in the red margin, like a numbered exercise.
import { isDialogue } from "../../lib/lesson";
import type { TranscriptSegment } from "../../types";
import { VocabText } from "./VocabText";

const BOX =
  "thin-scrollbar m-0 max-h-[440px] overflow-y-auto rounded-sm bg-paper ruled-[32px] px-4 py-1.5 leading-[32px] shadow-[inset_0_0_0_1.5px_var(--rule-soft)] max-sm:max-h-[360px]";

// The space between paragraphs is one ruled line.
const PARAGRAPH =
  "mb-[32px] grid grid-cols-[28px_1fr] gap-2.5 font-read [counter-increment:para] before:[border-right:2px_solid_var(--margin-line)] before:pr-2 before:text-right before:text-[0.85rem] before:font-extrabold before:text-red-pen before:content-[counter(para)] last:mb-0";

export function Transcript({ segments, terms }: { segments: TranscriptSegment[]; terms: string[] }) {
  const sorted = [...segments].sort((a, b) => a.order - b.order);
  if (isDialogue(sorted)) {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
      <dl className={BOX} tabIndex={0} aria-label="Transcript">
        {sorted.map((s) => (
          <div
            key={s.order}
            className="grid grid-cols-[5.5rem_1fr] gap-2.5 max-sm:grid-cols-[1fr] max-sm:gap-0 max-sm:pb-1"
          >
            <dt className="font-extrabold text-blue-ink">{s.speaker}</dt>
            <dd className="m-0 font-read">
              <VocabText text={s.text} terms={terms} highlight />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
    <ol className={`${BOX} list-none [counter-reset:para]`} tabIndex={0} aria-label="Transcript">
      {sorted.map((s) => (
        <li key={s.order} className={PARAGRAPH}>
          <span>
            <VocabText text={s.text} terms={terms} highlight />
          </span>
        </li>
      ))}
    </ol>
  );
}
