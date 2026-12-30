import { parseBold } from "../../../lib/parseBold";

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
                // The gap in a sentence: a line to write on.
                <span key={j} className="mx-0.75 inline-block min-w-18.5 border-b-2 border-b-ink-soft">
                  <span className="sr-only">blank</span>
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
