// The top card of S3's read mode: the info, the title, the buttons, the media and "Jump to".
import type { RefObject } from "react";
import { Button, ButtonLink } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { Spinner } from "../../components/Spinner";
import type { Lesson } from "../../types";
import { AudioPlayer } from "./AudioPlayer";
import { JumpRow, type Part } from "./JumpNav";
import { LessonInfo } from "./LessonInfo";
import { QuizNotice, type Generate } from "./QuizNotice";
import type { AudioControl } from "./useAudio";
import { VideoPlayer } from "./VideoPlayer";
import { PAGE_PATHS } from "../../constants/pagePaths";

// Edit, Start quiz and Create quiz: smaller than the page's main buttons, so they do not crowd the
// title. "!" where Button's own size says otherwise.
const CARD_BUTTON = "h-9 min-h-9! gap-1.5! px-3.5! py-0! text-[0.88rem]! [&_svg]:size-[15px]!";

interface Props {
  lesson: Lesson;
  generate: Generate;
  onEdit: () => void;
  audio: AudioControl;
  audioSrc?: string; // only for an audio lesson
  parts: Part[];
  rowRef: RefObject<HTMLElement | null>;
  onJump: (id: string) => void;
}

export function LessonCard({ lesson, generate, onEdit, audio, audioSrc, parts, rowRef, onJump }: Props) {
  const owner = lesson.canEdit;
  const hasQuiz = lesson.status === "READY";
  const generating = generate.isPending || lesson.status === "GENERATING_QUIZ";

  return (
    <header className="rounded-(--radius) bg-paper p-(--pad) shadow-paper">
      <div className="px-(--pad) pt-(--pad) pb-3 max-sm:px-4.5 max-sm:pt-4.5 max-sm:pb-3.5">
        <div className="flex items-start gap-6 max-sm:flex-col max-sm:gap-4">
          <div className="min-w-0 flex-1">
            <LessonInfo lesson={lesson} />
            {/* Room between the info line and the title, in the same deep blue as the other screens' titles. */}
            <h1 className="mx-0 mt-7 mb-2 text-xl font-black text-blue-ink max-sm:text-[1.55rem]">{lesson.title}</h1>
            {lesson.description && <p className="m-0 max-w-[60ch] text-ink-soft">{lesson.description}</p>}
          </div>
          <div className="flex flex-none gap-2.5 max-sm:w-full max-sm:*:flex-1">
            {owner && (
              <Button variant="quiet" className={CARD_BUTTON} onClick={onEdit} disabled={generating}>
                <Icon name="edit" />
                Edit
              </Button>
            )}
            {hasQuiz ? (
              <ButtonLink className={CARD_BUTTON} to={PAGE_PATHS.quiz(lesson.id)}>
                Start quiz
              </ButtonLink>
            ) : (
              owner && (
                <Button className={CARD_BUTTON} onClick={() => generate.mutate()} disabled={generating}>
                  {generating && <Spinner onBlue />}
                  {generating ? "Creating quiz..." : "Create quiz"}
                </Button>
              )
            )}
          </div>
        </div>

        <QuizNotice lesson={lesson} generate={generate} generating={generating} />
      </div>

      {audioSrc !== undefined && (
        // When the audio cannot play, the box is only as wide as its message.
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
