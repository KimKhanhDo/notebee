import { KeyNote } from "./KeyNote";
import type { TooLong } from "./tooLong";

const NOTES: Record<TooLong | "TEXT_OWN_KEY" | "WORDS_OWN_KEY", { title: string; text: string }> = {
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
  TEXT_OWN_KEY: {
    title: "This text is too long",
    text: "A lesson can hold 500,000 characters. Use a shorter part.",
  },
  WORDS_OWN_KEY: {
    title: "This list is too long",
    text: "A lesson can hold 500 words. Take some out.",
  },
};

// A key does not change how big a PDF file can be. With one, a page or a PDF has the text's note.
function noteFor(what: TooLong, ownKey: boolean) {
  if (!ownKey || what === "PDF_FILE") return NOTES[what];
  return NOTES[what === "WORDS" ? "WORDS_OWN_KEY" : "TEXT_OWN_KEY"];
}

interface Props {
  what: TooLong;
  ownKey: boolean;
  onToSettings: () => void;
}

export function TooLongNote({ what, ownKey, onToSettings }: Props) {
  const { title, text } = noteFor(what, ownKey);
  const keyHelps = !ownKey && what !== "PDF_FILE";
  return (
    <KeyNote
      className="mt-3.5"
      title={title}
      icon={keyHelps ? "key" : "file"}
      onAddKey={keyHelps ? onToSettings : undefined}
    >
      {text}
    </KeyNote>
  );
}
