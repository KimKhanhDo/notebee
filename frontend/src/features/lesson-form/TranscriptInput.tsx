// S2 "Other ways" (S2-AC7): three rows in one card on the right, Transcript (pasted text), Upload PDF and Word
// list (no transcript), working as tabs; the chosen way's box takes the place of the link in the card.
// Arrow keys, Home and End move between the cards.
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { mustExist } from "../../lib/mustExist";
import { countWords, wordList, type OtherWay, type TranscriptDraft } from "./create";
import { FileIcon, LinkIcon, ListIcon, TextIcon } from "./icons";
import { RequiredStar } from "./LessonInfoFields";

const WAYS: { value: OtherWay; label: string; about: string; icon: ReactNode }[] = [
  { value: "PASTE", label: "Transcript", about: "Paste the text", icon: <TextIcon /> },
  { value: "PDF", label: "Upload PDF", about: "A PDF of the lesson", icon: <FileIcon /> },
  { value: "NONE", label: "Word list", about: "One word or phrase per line", icon: <ListIcon /> },
];

const tabId = (id: string, way: OtherWay) => `${id}-way-${way}`;
const panelId = (id: string) => `${id}-way-panel`;

interface CardsProps {
  id: string; // shared with WayPanel, which the cards control
  transcript: TranscriptDraft;
  onChoose: (way: OtherWay) => void;
  nudge: boolean; // after "Could not read this page": outline the two ways the message names
}

export function OtherWayCards({ id, transcript, onChoose, nudge }: CardsProps) {
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const chosen = transcript.otherWay ? transcript.tab : undefined;
  const [focusAt, setFocusAt] = useState(0); // the card Tab reaches while no way is chosen

  // Once a way is chosen, the arrow keys choose the next one too; before that they only move between
  // the cards, and Enter or Space chooses one.
  function onKeyDown(e: KeyboardEvent, i: number) {
    const last = WAYS.length - 1;
    const next = {
      ArrowDown: i === last ? 0 : i + 1,
      ArrowRight: i === last ? 0 : i + 1,
      ArrowUp: i === 0 ? last : i - 1,
      ArrowLeft: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (chosen) onChoose(WAYS[next].value);
    else setFocusAt(next);
    cards.current[next]?.focus();
  }

  return (
    <section className="other-ways" aria-labelledby={`${id}-other-ways`}>
      <h2 id={`${id}-other-ways`}>Other ways</h2>
      <p>When the page cannot be read, or there is no page.</p>
      <div role="tablist" aria-labelledby={`${id}-other-ways`} aria-orientation="vertical" className="other-ways__list">
        {WAYS.map((w, i) => {
          const selected = chosen === w.value;
          const nudged = nudge && !chosen && w.value !== "NONE";
          return (
            <button
              key={w.value}
              ref={(el) => {
                cards.current[i] = el;
              }}
              type="button"
              role="tab"
              id={tabId(id, w.value)}
              aria-selected={selected}
              aria-controls={selected ? panelId(id) : undefined}
              aria-labelledby={`${tabId(id, w.value)}-name`}
              aria-describedby={`${tabId(id, w.value)}-about`}
              tabIndex={(chosen ? selected : i === focusAt) ? 0 : -1}
              className={nudged ? "way-card way-card--nudge" : "way-card"}
              onClick={() => onChoose(w.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onFocus={() => setFocusAt(i)}
            >
              <span className="way-card__icon">{w.icon}</span>
              <span className="way-card__text">
                <span id={`${tabId(id, w.value)}-name`} className="way-card__name">
                  {w.label}
                </span>
                <span id={`${tabId(id, w.value)}-about`} className="way-card__about">
                  {w.about}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface PanelProps {
  id: string;
  transcript: TranscriptDraft;
  onChange: (transcript: TranscriptDraft) => void;
  onUseLink: () => void;
}

// The chosen way's box. Every box stays mounted (only hidden), so a chosen PDF stays in its file
// picker while another way or the link is used: a file input's selection cannot be set back from state.
export function WayPanel({ id, transcript, onChange, onUseLink }: PanelProps) {
  const set = (changes: Partial<TranscriptDraft>) => onChange({ ...transcript, ...changes });
  const fileInput = useRef<HTMLInputElement>(null);
  const [notPdf, setNotPdf] = useState(false); // a dropped file that is not a PDF
  const way = mustExist(WAYS.find((w) => w.value === transcript.tab));
  const words = wordList(transcript.words).length;

  return (
    <div
      id={panelId(id)}
      role="tabpanel"
      aria-labelledby={tabId(id, transcript.tab)}
      hidden={!transcript.otherWay}
      className="way-panel"
    >
      <div className="way-panel__head">
        <span className="way-panel__icon">{way.icon}</span>
        {/* For a pasted transcript the name is the box's label, so a screen reader does not hear
            "Transcript" once more from a hidden label. */}
        {transcript.tab === "PASTE" ? (
          <label className="way-panel__name" htmlFor={`${id}-paste`}>
            {way.label}
            <RequiredStar />
          </label>
        ) : (
          <span className="way-panel__name">
            {way.label}
            <RequiredStar />
          </span>
        )}
        <button type="button" className="button button--quiet button--small" onClick={onUseLink}>
          <LinkIcon />
          Use a link instead
        </button>
      </div>

      <div hidden={transcript.tab !== "PASTE"}>
        <textarea
          id={`${id}-paste`}
          className="lined"
          placeholder="Paste the lesson's text here"
          rows={9}
          value={transcript.text}
          onChange={(e) => set({ text: e.target.value })}
        />
        <p className="way-panel__count">{wordsLabel(countWords(transcript.text))}</p>
      </div>

      <div hidden={transcript.tab !== "PDF"}>
        <label className="pdf-drop" hidden={!!transcript.file}>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf"
            aria-label="PDF file"
            onChange={(e) => {
              // accept= only filters the file picker: a dropped file can be anything.
              const file = e.target.files?.[0];
              const pdf = !file || file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
              setNotPdf(!pdf);
              if (!pdf) e.target.value = "";
              set({ file: pdf ? file : undefined });
            }}
          />
          <FileIcon />
          <strong>Drop a PDF here</strong>
          <span>
            or <u>choose a file</u>
          </span>
        </label>
        {notPdf && (
          <p className="field-error" role="alert">
            Only a PDF can be used here.
          </p>
        )}
        {transcript.file && (
          <div className="pdf-file">
            <FileIcon />
            <span className="pdf-file__name">
              <span>{transcript.file.name}</span>
              <span className="pdf-file__size">{fileSize(transcript.file.size)}</span>
            </span>
            <button
              type="button"
              className="button button--quiet button--small"
              onClick={() => {
                if (fileInput.current) fileInput.current.value = "";
                set({ file: undefined });
                requestAnimationFrame(() => fileInput.current?.focus()); // the strip goes; the picker comes back
              }}
            >
              Remove
            </button>
          </div>
        )}
      </div>

      <div hidden={transcript.tab !== "NONE"}>
        <textarea
          className="lined"
          aria-label="Words, one per line"
          placeholder="One word or phrase per line"
          rows={8}
          value={transcript.words}
          onChange={(e) => set({ words: e.target.value })}
        />
        <p className="way-panel__count">{wordsLabel(words)}</p>
      </div>
    </div>
  );
}

const wordsLabel = (n: number) => `${n} ${n === 1 ? "word" : "words"}`;

function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
