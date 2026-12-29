// The chosen other way's box, in place of the link (S2-AC7). Every box stays mounted (only hidden), so a
// chosen PDF stays in its file picker while another way or the link is used: a file input's selection
// cannot be set back from state.
import { Button } from "../../components/Button";
import { TextArea } from "../../components/TextFields";
import { mustExist } from "../../lib/mustExist";
import { countWords, wordList, type TranscriptDraft } from "./create";
import { RequiredStar } from "../../components/Field";
import { LinkIcon } from "./icons";
import { PdfDrop } from "./PdfDrop";
import { panelId, tabId, WAYS } from "./ways";

const NAME = "text-[1.05rem] font-black";
const COUNT = "mt-1 mb-0 text-right text-[0.8rem] font-semibold text-ink-soft";

interface Props {
  id: string;
  transcript: TranscriptDraft;
  onChange: (transcript: TranscriptDraft) => void;
  onUseLink: () => void;
}

export function WayPanel({ id, transcript, onChange, onUseLink }: Props) {
  const set = (changes: Partial<TranscriptDraft>) => onChange({ ...transcript, ...changes });
  const way = mustExist(WAYS.find((w) => w.value === transcript.tab));
  const words = wordList(transcript.words).length;

  return (
    <div id={panelId(id)} role="tabpanel" aria-labelledby={tabId(id, transcript.tab)} hidden={!transcript.otherWay}>
      <div className="mt-0 mb-2.5 flex flex-wrap items-center gap-2.5">
        <span className="grid size-7 place-items-center rounded-[8px] bg-blue-tint text-blue [&_svg]:size-4">
          {way.icon}
        </span>
        {/* For a pasted transcript the name is the box's label, so a screen reader does not hear
            "Transcript" once more from a hidden label. */}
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
          <LinkIcon />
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
        <p className={COUNT}>{wordsLabel(countWords(transcript.text))}</p>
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
        />
        <p className={COUNT}>{wordsLabel(words)}</p>
      </div>
    </div>
  );
}

const wordsLabel = (n: number) => `${n} ${n === 1 ? "word" : "words"}`;
