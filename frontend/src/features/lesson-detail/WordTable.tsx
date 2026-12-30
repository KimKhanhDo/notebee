import type { ReactNode } from "react";
import { VocabGroupHead } from "./VocabGroupHead";
import { TABLE } from "./vocabTable";
import { VocabTableHead } from "./VocabTableHead";

const COLUMNS = [
  { label: "Word / phrase", width: "w-[34%]" },
  { label: "Word type", width: "w-[14%]" },
  { label: "Meaning", width: "w-[20%]" },
  { label: "Actions", width: "w-44", readOutOnly: true },
];

interface Props {
  headingId: string;
  name: string;
  words: number;
  className?: string;
  children: ReactNode;
}

export function WordTable({ headingId, name, words, className, children }: Props) {
  return (
    <div className={className}>
      <VocabGroupHead id={headingId} name={name} words={words} />
      {/* A table wider than a narrow screen scrolls on its own. */}
      <div className="overflow-x-auto">
        <table className={TABLE} aria-labelledby={headingId}>
          <VocabTableHead columns={COLUMNS} />
          {/* On a wide screen, no rule under the last word. */}
          <tbody className="[&>tr:last-child>*]:border-b-0">{children}</tbody>
        </table>
      </div>
    </div>
  );
}
