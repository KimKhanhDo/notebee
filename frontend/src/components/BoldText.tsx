import { parseBold } from "../lib/lesson";

// Text with **...** shown in bold: the word a question asks about in an S4 prompt. A gap (___) is
// drawn as a line to write on, read out as "blank". S3 notes are plain text and use VocabText instead.
export function BoldText({ text }: { text: string }) {
  return (
    <>
      {parseBold(text).map((p, i) =>
        p.bold ? (
          <strong key={i}>{p.text}</strong>
        ) : (
          <span key={i}>
            {p.text.split(/(_{3,})/).map((part, j) =>
              j % 2 === 1 ? (
                <span key={j} className="blank">
                  <span className="visually-hidden">blank</span>
                </span>
              ) : (
                part
              ),
            )}
          </span>
        ),
      )}
    </>
  );
}
