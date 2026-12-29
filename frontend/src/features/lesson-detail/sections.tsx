// S3 read-mode sections (screens.md, "S3 - Lesson detail").
import type { ReactNode } from "react";
import { Icon } from "../../components/Icon";
import { LevelTag } from "../../components/LevelTag";
import { wordCount } from "./words";
import { boldTerms, groupVocab, isDialogue, partOfSpeechLabel, playerSource, sourceDisplay } from "../../lib/lesson";
import type { GrammarPoint, Lesson, Media, TranscriptSegment, VocabEntry } from "../../types";

// A titled section on its own paper block; its heading names it for screen readers and tests,
// and takes the focus when "Jump to" scrolls to it.
export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={`paper-block lesson-section lesson-section--${id}`} aria-labelledby={id}>
      <h2 id={id} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </section>
  );
}

// One line under the title: level, topics, series, source. Missing items are left out.
export function LessonInfo({ lesson }: { lesson: Lesson }) {
  const source = lesson.source ? sourceDisplay(lesson.source) : undefined;
  return (
    <ul className="lesson-info" aria-label="Lesson info">
      <li>
        <LevelTag level={lesson.level} />
      </li>
      {lesson.topics.map((t) => (
        <li key={t.id} className="lesson-info__topic">
          {t.name}
        </li>
      ))}
      {/* On a phone the series and source go on their own line. */}
      {(lesson.series || source) && <li className="lesson-info__break" aria-hidden="true" />}
      {lesson.series && <li className="lesson-info__text">{lesson.series}</li>}
      {source && (
        <li className="lesson-info__text">
          {source.href ? (
            <a href={source.href} target="_blank" rel="noreferrer">
              {source.text}
            </a>
          ) : (
            source.text
          )}
        </li>
      )}
    </ul>
  );
}

// A YouTube video, or a link when the video cannot be embedded. Audio has its own player (AudioPlayer).
export function VideoPlayer({ media, title }: { media: Media; title: string }) {
  const source = playerSource(media);
  return (
    <div className="video-player">
      {source.kind === "youtube" && (
        // A sandbox would stop the YouTube player, which needs its own scripts.
        // oxlint-disable-next-line react/iframe-missing-sandbox
        <iframe
          src={source.src}
          title={`Video: ${title}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
      {source.kind === "link" && (
        <a href={source.href} target="_blank" rel="noreferrer">
          Open the video
        </a>
      )}
    </div>
  );
}

// Plain notes text with every vocabulary term in bold, so the bold follows the word list. The transcript
// adds the yellow highlighter; the summary keeps bold only, so a short paragraph with many words stays calm.
export function VocabText({ text, terms, highlight = false }: { text: string; terms: string[]; highlight?: boolean }) {
  return (
    <>
      {boldTerms(text, terms).map((p, i) =>
        p.bold ? (
          <strong key={i} className={highlight ? "highlight" : undefined}>
            {p.text}
          </strong>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

// A dialogue shows the speaker of each part; a reading shows paragraph numbers.
export function Transcript({ segments, terms }: { segments: TranscriptSegment[]; terms: string[] }) {
  const sorted = [...segments].sort((a, b) => a.order - b.order);
  if (isDialogue(sorted)) {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
      <dl className="transcript transcript--dialogue" tabIndex={0} aria-label="Transcript">
        {sorted.map((s) => (
          <div key={s.order} className="transcript__turn">
            <dt>{s.speaker}</dt>
            <dd>
              <VocabText text={s.text} terms={terms} highlight />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
    <ol className="transcript transcript--reading" tabIndex={0} aria-label="Transcript">
      {sorted.map((s) => (
        <li key={s.order}>
          <span>
            <VocabText text={s.text} terms={terms} highlight />
          </span>
        </li>
      ))}
    </ol>
  );
}

// 🔊 says the word aloud with the browser's own speech: no AI call, nothing stored (S3-AC15).
// Hidden in a browser that cannot speak.
function SpeakButton({ term }: { term: string }) {
  if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return null;
  function say() {
    const utterance = new SpeechSynthesisUtterance(term);
    utterance.lang = "en-GB";
    // A word still being said stops for the new one. Only then: some browsers drop a word spoken straight after cancel().
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }
  return (
    <button type="button" className="speak-button" aria-label={`Say ${term}`} onClick={say}>
      <Icon name="speaker" />
    </button>
  );
}

// One table per group, like the Notion notes, with the number of words beside the group's name.
// The Example column lists the example from the lesson (absent when there is no transcript), then
// the extra example, marked "+". On a phone each row becomes a small entry (lesson-detail.css).
export function Vocabulary({ vocab }: { vocab: VocabEntry[] }) {
  return groupVocab(vocab).map((g, i) => (
    <div key={g.name} className="vocab-group">
      <div className="vocab-group__head">
        <h3 id={`vocab-group-${i}`}>{g.name}</h3>
        <span className="vocab-group__count">{wordCount(g.entries.length)}</span>
      </div>
      <div className="table-scroll">
        <table className="vocab-table" aria-labelledby={`vocab-group-${i}`}>
          <thead>
            <tr>
              <th scope="col">Word / phrase</th>
              <th scope="col">Word type</th>
              <th scope="col">Meaning</th>
              <th scope="col">Example</th>
            </tr>
          </thead>
          <tbody>
            {g.entries.map((v) => (
              <tr key={v.id}>
                <th scope="row">
                  {/* The word first, so the row is named by it; the 🔊 button is drawn before it. */}
                  <span className="vocab-word">
                    <strong>{v.term}</strong>
                    <SpeakButton term={v.term} />
                  </span>
                </th>
                <td className="vocab-table__type">{partOfSpeechLabel(v.partOfSpeech)}</td>
                <td className="vocab-table__meaning" lang="vi">
                  {v.meaning}
                </td>
                <td className="vocab-table__examples">
                  <ul className="vocab-examples">
                    {v.exampleFromLesson && <li className="vocab-examples__lesson">{v.exampleFromLesson}</li>}
                    <li className="vocab-examples__extra">{v.exampleExtra}</li>
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  ));
}

export function Grammar({ points }: { points: GrammarPoint[] }) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
    <ul className="grammar-list" tabIndex={0} aria-label="Grammar points">
      {points.map((g, i) => (
        <li key={i}>
          <p className="grammar__structure">
            <strong className="marker">{g.structure}</strong>
          </p>
          <p lang="vi">{g.usage}</p>
          <p className="grammar__example">{g.example}</p>
        </li>
      ))}
    </ul>
  );
}

export function Tips({ tips }: { tips: string[] }) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box: the keyboard must reach it to scroll
    <ol className="tips-list" lang="vi" tabIndex={0} aria-label="Study tips">
      {tips.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ol>
  );
}
