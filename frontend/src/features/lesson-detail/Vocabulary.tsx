import { partOfSpeechLabel } from "../../lib/partOfSpeech";
import { groupVocab } from "./groupVocab";
import type { VocabEntry } from "../../types";
import { SpeakButton } from "./SpeakButton";
import { VocabGroupHead } from "./VocabGroupHead";
import { CELL, ROW, TABLE } from "./vocabTable";
import { VocabTableHead } from "./VocabTableHead";

const COLUMNS = [
  { label: "Word / phrase", width: "w-[24%]" },
  { label: "Word type", width: "w-[14%]" },
  { label: "Meaning", width: "w-[20%]" },
  { label: "Example" },
];

const PHONE_ROW = `${ROW} max-sm:gap-x-2 max-sm:gap-y-1`;
const TOP_CELL = `${CELL} align-top`;

export function Vocabulary({ vocab }: { vocab: VocabEntry[] }) {
  return groupVocab(vocab).map((g, i) => (
    <div key={g.name} className={i === 0 ? "mt-6" : "mt-10"}>
      <VocabGroupHead id={`vocab-group-${i}`} name={g.name} words={g.entries.length} />
      {/* The scroll box is widened and padded back by the 8px the speaker's hit area needs on a phone,
          so the box does not clip it. */}
      <div className="overflow-x-auto max-sm:-mx-2 max-sm:px-2">
        <table className={TABLE} aria-labelledby={`vocab-group-${i}`}>
          <VocabTableHead columns={COLUMNS} />
          <tbody className="[&>tr:last-child]:border-b-0 [&>tr:last-child>*]:border-b-0">
            {g.entries.map((v) => (
              <tr key={v.id} className={PHONE_ROW}>
                <th scope="row" className={TOP_CELL}>
                  <span className="flex items-center gap-2 font-read">
                    <strong className="font-extrabold">{v.term}</strong>
                    <SpeakButton term={v.term} />
                  </span>
                </th>
                <td className={`${TOP_CELL} text-ink-soft max-sm:self-center max-sm:text-[0.78rem] max-sm:font-bold`}>
                  {partOfSpeechLabel(v.partOfSpeech)}
                </td>
                <td className={`${TOP_CELL} max-sm:col-span-full`} lang="vi">
                  {v.meaning}
                </td>
                <td className={`${TOP_CELL} max-sm:col-span-full max-sm:text-[0.9rem]`}>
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
