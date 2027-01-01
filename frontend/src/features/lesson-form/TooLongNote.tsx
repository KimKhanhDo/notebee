import { KeyNote } from "./KeyNote";
import type { TooLong } from "./tooLong";

const NOTES: Record<TooLong, { title: string; text: string }> = {
  TEXT: {
    title: "This text is too long for a free lesson",
    text: "A free lesson can hold 50,000 characters, about 1\u00a0hour of speech. Paste a shorter part, or add your own AI key to use all of it.",
  },
  WORDS: {
    title: "This list is too long for a free lesson",
    text: "A free lesson can hold 50 words. Take some out, or add your own AI key to use them all.",
  },
  PAGE: {
    title: "This page is too long for a free lesson",
    text: "A free lesson can hold 50,000 characters, about 1\u00a0hour of speech. Paste just the part you want as a transcript, or add your own AI key to use the whole page.",
  },
  PDF: {
    title: "This PDF is too long for a free lesson",
    text: "A free lesson can hold 50,000 characters, about 1\u00a0hour of speech. Choose a shorter PDF, or add your own AI key to use all of it.",
  },
  PDF_FILE: {
    title: "This PDF is too big",
    text: "A PDF can be 10 MB at most. Choose a smaller file, or paste the text as a transcript.",
  },
};

export function TooLongNote({ what, onToSettings }: { what: TooLong; onToSettings: () => void }) {
  const keyHelps = what !== "PDF_FILE";
  return (
    <KeyNote
      className="mt-3.5"
      title={NOTES[what].title}
      icon={keyHelps ? "key" : "file"}
      onAddKey={keyHelps ? onToSettings : undefined}
    >
      {NOTES[what].text}
    </KeyNote>
  );
}
