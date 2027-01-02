import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { FieldError, TextArea } from "../../components/TextFields";
import { MAX_TERM } from "../../constants/limits";
import { counted } from "../../lib/format";
import { mustExist } from "../../lib/mustExist";
import { countWords, wordList, type TranscriptDraft } from "./create";
import { RequiredStar } from "../../components/Field";
import { PdfDrop } from "./PdfDrop";
import type { TooLong } from "./tooLong";
import { panelId, tabId, WAYS } from "./ways";

const NAME = "text-[1.05rem] font-black";

interface Props {
  id: string;
  transcript: TranscriptDraft;
  tooLong?: TooLong;
  limits: { characters: number; words: number };
  hasLongWord: boolean; // in the word list, while it is the chosen way
  onChange: (transcript: TranscriptDraft) => void;
  onUseLink: () => void;
}

export function WayPanel({ id, transcript, tooLong, limits, hasLongWord, onChange, onUseLink }: Props) {
  const set = (changes: Partial<TranscriptDraft>) => onChange({ ...transcript, ...changes });
  const way = mustExist(WAYS.find((w) => w.value === transcript.tab));
  const words = wordList(transcript.words).length;

  // Every box stays mounted (only hidden), so a chosen PDF stays in its file picker while another way
  // or the link is used: a file input's selection cannot be set back from state.
  return (
    <div id={panelId(id)} role="tabpanel" aria-labelledby={tabId(id, transcript.tab)} hidden={!transcript.otherWay}>
      <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
        <span className="grid size-7 place-items-center rounded-[8px] bg-blue-tint text-blue [&_svg]:size-4">
          {way.icon}
        </span>
        {/* The box's own label, so a screen reader does not hear "Transcript" twice. */}
        {transcript.tab === "PASTE" ? (
          <label className={NAME} htmlFor={`${id}-paste`}>
            {way.label}
            <RequiredStar />
          </label>
        ) : (
          <span className={NAME}>
            {way.label}
            <RequiredStar />
          </span>
        )}
        <Button variant="quiet" size="small" className="ml-auto" onClick={onUseLink}>
          <Icon name="link" />
          Use a link instead
        </Button>
      </div>

      <div hidden={transcript.tab !== "PASTE"}>
        <TextArea
          id={`${id}-paste`}
          lined
          placeholder="Paste the lesson's text here"
          rows={9}
          value={transcript.text}
          onChange={(e) => set({ text: e.target.value })}
        />
        <Count over={tooLong === "TEXT"}>
          {tooLong === "TEXT"
            ? outOf(transcript.text.trim().length, limits.characters, "characters")
            : counted(countWords(transcript.text), "word")}
        </Count>
      </div>

      <div hidden={transcript.tab !== "PDF"}>
        <PdfDrop file={transcript.file} onChange={(file) => set({ file })} />
      </div>

      <div hidden={transcript.tab !== "NONE"}>
        <TextArea
          lined
          aria-label="Words, one per line"
          placeholder="One word or phrase per line"
          rows={8}
          value={transcript.words}
          onChange={(e) => set({ words: e.target.value })}
          aria-invalid={hasLongWord || undefined}
          aria-describedby={hasLongWord ? `${id}-long-word` : undefined}
        />
        {hasLongWord && (
          <FieldError id={`${id}-long-word`}>Each word or phrase can be {MAX_TERM} characters at most.</FieldError>
        )}
        <Count over={tooLong === "WORDS"}>
          {tooLong === "WORDS" ? outOf(words, limits.words, "words") : counted(words, "word")}
        </Count>
      </div>
    </div>
  );
}

function outOf(count: number, limit: number, unit: string): string {
  return `${count.toLocaleString("en-AU")} of ${limit.toLocaleString("en-AU")} ${unit}`;
}

function Count({ over, children }: { over: boolean; children: string }) {
  const look = over ? "font-extrabold text-blue-ink tabular-nums" : "font-semibold text-ink-soft";
  return <p className={`mt-1 text-right text-[0.8rem] ${look}`}>{children}</p>;
}
