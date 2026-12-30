import { parseBold } from "../lib/parseBold";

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
