// One table per group, like the Notion notes, with the number of words beside the group's name.
// The Example column lists the example from the lesson (absent when there is no transcript), then
// the extra example, marked "+".
import { groupVocab, partOfSpeechLabel } from "../../lib/lesson";
import type { VocabEntry } from "../../types";
import { SpeakButton } from "./SpeakButton";
import { VocabGroupHead } from "./VocabGroupHead";

// On a phone each row becomes a small entry: 🔊, the word and its type, then the meaning and examples.
// The head stays for screen readers.
const ROW =
  "max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-2 max-sm:gap-y-1 max-sm:border-b max-sm:border-rule-soft max-sm:py-3";
const PHONE_CELL = "max-sm:block max-sm:border-0 max-sm:p-0";
const HEAD = `border-b-[1.5px] border-rule px-2.5 py-2 text-left text-[0.78rem] font-extrabold text-ink-soft ${PHONE_CELL}`;
const CELL = `border-b border-rule-soft px-2.5 py-3 text-left align-top font-normal ${PHONE_CELL}`;

export function Vocabulary({ vocab }: { vocab: VocabEntry[] }) {
  return groupVocab(vocab).map((g, i) => (
    // The first group sits a little closer to the "Vocabulary" heading than the groups do to each other.
    <div key={g.name} className={i === 0 ? "mt-6" : "mt-10"}>
      <VocabGroupHead id={`vocab-group-${i}`} name={g.name} words={g.entries.length} />
      {/* On a phone the speaker sits on the table's left edge: the scroll box is widened by its 8px hit
          area, so the box does not clip it, and padded back so the text stays in place. */}
      <div className="overflow-x-auto max-sm:-mx-2 max-sm:px-2">
        <table className="w-full border-collapse text-[0.94rem]" aria-labelledby={`vocab-group-${i}`}>
          <thead className="max-sm:absolute max-sm:size-px max-sm:overflow-hidden max-sm:[clip-path:inset(50%)]">
            <tr className={ROW}>
              <th scope="col" className={`w-[24%] ${HEAD}`}>
                Word / phrase
              </th>
              <th scope="col" className={`w-[14%] ${HEAD}`}>
                Word type
              </th>
              <th scope="col" className={`w-[20%] ${HEAD}`}>
                Meaning
              </th>
              <th scope="col" className={HEAD}>
                Example
              </th>
            </tr>
          </thead>
          {/* No rule under the last word. */}
          <tbody className="[&>tr:last-child]:border-b-0 [&>tr:last-child>*]:border-b-0">
            {g.entries.map((v) => (
              <tr key={v.id} className={ROW}>
                <th scope="row" className={CELL}>
                  {/* The word first, so the row is named by it; the 🔊 button is drawn before it. */}
                  <span className="flex items-center gap-2 font-read">
                    <strong className="font-extrabold">{v.term}</strong>
                    <SpeakButton term={v.term} />
                  </span>
                </th>
                <td className={`${CELL} text-ink-soft max-sm:self-center max-sm:text-[0.78rem] max-sm:font-bold`}>
                  {partOfSpeechLabel(v.partOfSpeech)}
                </td>
                <td className={`${CELL} max-sm:col-span-full`} lang="vi">
                  {v.meaning}
                </td>
                <td className={`${CELL} max-sm:col-span-full max-sm:text-[0.9rem]`}>
                  <ul className="m-0 grid list-none gap-1 p-0 font-read">
                    {v.exampleFromLesson && <li>{v.exampleFromLesson}</li>}
                    <li className="text-ink-soft before:font-extrabold before:text-blue before:content-['+_']">
                      {v.exampleExtra}
                    </li>
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  ));
}
