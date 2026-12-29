// S3's read mode: the lesson card, the slim bar that stays once the card has gone, then each part on
// its own paper block, Grammar and Study tips side by side on a wide screen.
import { useMemo, useRef } from "react";
import { playerSource } from "../../lib/lesson";
import type { Lesson } from "../../types";
import { JumpBar } from "./JumpNav";
import { LessonCard } from "./LessonCard";
import { lessonParts } from "./lessonParts";
import type { Generate } from "./QuizNotice";
import { Section } from "./Section";
import { useAudio } from "./useAudio";
import { useJumpState } from "./useJumpState";
import "./lesson-reading.css";

interface Props {
  lesson: Lesson;
  generate: Generate;
  onEdit: () => void;
}

export function ReadView({ lesson, generate, onEdit }: Props) {
  const source = lesson.media ? playerSource(lesson.media) : undefined;
  const audioSrc = source?.kind === "audio" ? source.src : undefined;
  const audio = useAudio(audioSrc);
  const rowRef = useRef<HTMLElement>(null);

  // Built once per lesson, so the audio's time ticking does not redraw the transcript and tables.
  const parts = useMemo(() => lessonParts(lesson), [lesson]);
  const jump = useJumpState(rowRef, parts);
  const side = parts.filter((p) => p.id === "grammar" || p.id === "tips");
  const main = parts.filter((p) => !side.includes(p));

  return (
    <article className="lesson-reading flex flex-col gap-[18px]" data-lesson-wide>
      <LessonCard
        lesson={lesson}
        generate={generate}
        onEdit={onEdit}
        audio={audio}
        audioSrc={audioSrc}
        parts={parts}
        rowRef={rowRef}
        onJump={jump.jump}
      />

      {parts.length > 0 && (
        <JumpBar
          parts={parts}
          shown={jump.shown}
          active={jump.active}
          audio={audioSrc !== undefined ? audio : undefined}
          onJump={jump.jump}
        />
      )}

      <div className="grid gap-[18px]">
        {main.map((p) => (
          <Section key={p.id} id={p.id} title={p.label}>
            {p.content}
          </Section>
        ))}
        {side.length > 0 && (
          // Side by side, the two are as tall as each other.
          <div className="lesson-parts__side grid items-start gap-[18px] min-[56rem]:has-[>:nth-child(2)]:grid-cols-[1fr_1fr] min-[56rem]:has-[>:nth-child(2)]:items-stretch">
            {side.map((p) => (
              <Section key={p.id} id={p.id} title={p.label}>
                {p.content}
              </Section>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
