import type { RefObject } from "react";
import { useAiUsage } from "../../../api/queries";
import type { Lesson } from "../../../types";
import { AudioPlayer } from "../player/AudioPlayer";
import { JumpRow, type Part } from "./JumpNav";
import { LessonButtons } from "./LessonButtons";
import { LessonInfo } from "./LessonInfo";
import { QuizNotice, type Generate } from "./QuizNotice";
import { firstQuizRefusal } from "./refusal";
import type { AudioControl } from "../player/useAudio";
import { VideoPlayer } from "../player/VideoPlayer";

interface Props {
  lesson: Lesson;
  generate: Generate;
  onEdit: () => void;
  audio: AudioControl;
  audioSrc?: string;
  parts: Part[];
  rowRef: RefObject<HTMLElement | null>;
  onJump: (id: string) => void;
}

export function LessonCard({ lesson, generate, onEdit, audio, audioSrc, parts, rowRef, onJump }: Props) {
  const generating = generate.isPending || lesson.status === "GENERATING_QUIZ";
  const { data, isSuccess } = useAiUsage();
  // Unknown while the last load failed: the numbers from before it may be out of date.
  const usage = isSuccess ? data : undefined;
  const firstRefusal = firstQuizRefusal(generate.error, usage);

  return (
    <header className="rounded-(--radius) bg-paper p-(--pad) shadow-paper">
      <div className="px-(--pad) pt-(--pad) pb-3 max-sm:px-4.5 max-sm:pt-4.5 max-sm:pb-3.5">
        {/* The buttons wrap under the title when there is no room beside it. */}
        <div className="flex items-start gap-6 max-sm:flex-col max-sm:gap-4 sm:flex-wrap">
          <div className="min-w-0 flex-1 sm:basis-64">
            <LessonInfo lesson={lesson} />
            <h1 className="mt-7 mb-2 text-xl font-black text-blue-ink max-sm:text-[1.55rem]">{lesson.title}</h1>
            {lesson.description && <p className="max-w-[60ch] text-ink-soft">{lesson.description}</p>}
          </div>
          <LessonButtons
            lesson={lesson}
            generate={generate}
            generating={generating}
            triesUsedUp={firstRefusal === "TRIES"}
            onEdit={onEdit}
          />
        </div>

        <QuizNotice
          lesson={lesson}
          generate={generate}
          generating={generating}
          usage={usage}
          firstRefusal={firstRefusal}
        />
      </div>

      {audioSrc !== undefined && (
        <div
          className={`mx-(--pad) rounded-[10px] bg-blue-tint px-3 py-2 text-[0.84rem] max-sm:mx-3.5 max-sm:px-3.5 max-sm:py-2.5 ${audio.failed ? "w-fit max-w-[calc(100%-2*var(--pad))]" : ""}`}
        >
          <AudioPlayer audio={audio} src={audioSrc} title={lesson.title} />
        </div>
      )}
      {lesson.media && audioSrc === undefined && (
        <div className="mx-(--pad) max-sm:mx-3.5">
          <VideoPlayer media={lesson.media} title={lesson.title} />
        </div>
      )}

      {parts.length > 0 && <JumpRow parts={parts} rowRef={rowRef} onJump={onJump} />}
    </header>
  );
}
