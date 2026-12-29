// The parts of a lesson in screens.md's order; a part with nothing in it is left out (S3-AC1).
import type { ReactNode } from "react";
import type { Lesson } from "../../types";
import { Grammar } from "./Grammar";
import type { Part } from "./JumpNav";
import { Tips } from "./Tips";
import { Transcript } from "./Transcript";
import { VocabText } from "./VocabText";
import { Vocabulary } from "./Vocabulary";

export function lessonParts(lesson: Lesson): (Part & { content: ReactNode })[] {
  const terms = lesson.vocab.map((v) => v.term);
  const parts: (Part & { content: ReactNode })[] = [];
  if (lesson.summary)
    parts.push({
      id: "summary",
      label: "Summary",
      content: (
        // The same size as the transcript.
        <p className="m-0 font-read text-base leading-[1.9]">
          <VocabText text={lesson.summary} terms={terms} />
        </p>
      ),
    });
  if (lesson.transcript.length > 0)
    parts.push({
      id: "transcript",
      label: "Transcript",
      content: <Transcript segments={lesson.transcript} terms={terms} />,
    });
  if (lesson.vocab.length > 0)
    parts.push({ id: "vocabulary", label: "Vocabulary", content: <Vocabulary vocab={lesson.vocab} /> });
  if (lesson.grammar.length > 0)
    parts.push({ id: "grammar", label: "Grammar", content: <Grammar points={lesson.grammar} /> });
  if (lesson.tips.length > 0) parts.push({ id: "tips", label: "Study tips", content: <Tips tips={lesson.tips} /> });
  return parts;
}
