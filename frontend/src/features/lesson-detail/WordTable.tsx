// One group's table in S3 edit mode, under the group's name. The rows are the caller's.
import type { ReactNode } from "react";
import { VocabGroupHead } from "./VocabGroupHead";

const HEAD = "border-b-[1.5px] border-rule px-2.5 py-2 text-left text-[0.78rem] font-extrabold text-ink-soft";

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
        <table className="w-full border-collapse text-[0.94rem]" aria-labelledby={headingId}>
          {/* Out of sight on a phone, still read out. */}
          <thead className="max-sm:absolute max-sm:size-px max-sm:overflow-hidden max-sm:[clip-path:inset(50%)]">
            <tr>
              <th scope="col" className={`w-[34%] ${HEAD}`}>
                Word / phrase
              </th>
              <th scope="col" className={`w-[14%] ${HEAD}`}>
                Word type
              </th>
              <th scope="col" className={`w-[20%] ${HEAD}`}>
                Meaning
              </th>
              <th scope="col" className={`w-44 ${HEAD}`}>
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          {/* On a wide screen, no rule under the last word. */}
          <tbody className="[&>tr:last-child>*]:border-b-0">{children}</tbody>
        </table>
      </div>
    </div>
  );
}
