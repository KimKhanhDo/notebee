import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { TitleField } from "../../components/Field";
import { LessonInfoFields } from "../../components/LessonInfoFields";
import { LevelField } from "../../components/LevelField";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { emptyDraft, type LessonInfoDraft } from "../../lib/lessonInfo";
import { canCreate, emptyTranscript, linkFrom, stillMissing, type OtherWay, type TranscriptDraft } from "./create";
import { FailureNote } from "./FailureNote";
import { LinkField } from "./LinkField";
import { OtherWayCards } from "./OtherWayCards";
import { useCreateLesson } from "./useCreateLesson";
import { WaitingCard } from "./WaitingCard";
import { WayPanel } from "./WayPanel";

export function AddLessonForm() {
  const id = useId();
  const [info, setInfo] = useState<LessonInfoDraft>(emptyDraft);
  const [transcript, setTranscript] = useState<TranscriptDraft>(emptyTranscript);
  const { send, cancel, sending, waiting, failure, clearFailure } = useCreateLesson(info, transcript);
  const ready = canCreate(info, transcript);
  const missing = stillMissing(info, transcript);
  const withLink = !transcript.otherWay;
  const linkBox = useRef<HTMLInputElement>(null);
  const createBox = useRef<HTMLButtonElement>(null);

  // S2-AC11: the form opens on the Link field, so a link can be pasted straight away.
  useEffect(() => linkBox.current?.focus(), []);

  // A failure note is about the last try: changing the way clears it.
  const chooseWay = (tab: OtherWay) => {
    clearFailure();
    setTranscript({ ...transcript, otherWay: true, tab });
  };
  const useLink = () => {
    clearFailure();
    setTranscript({ ...transcript, otherWay: false });
    requestAnimationFrame(() => linkBox.current?.focus()); // the button that was pressed is now hidden
  };
  const notALink = transcript.link.trim() !== "" && !linkFrom(transcript.link);

  // S2-AC15: Cancel on the waiting screen stops the request and brings the form back as it was.
  const cancelAndReturn = () => {
    cancel();
    requestAnimationFrame(() => createBox.current?.focus()); // the Cancel that was pressed is gone
  };

  // The form stays mounted (only hidden) while waiting, so after a failure everything typed is kept.
  return (
    <>
      {waiting && (
        <WaitingCard
          what={withLink ? transcript.link.replace(/^https?:\/\//, "") : info.title}
          onCancel={sending ? cancelAndReturn : undefined}
        />
      )}
      {/* "data-medium-wide" gives the page a little more room than most (Layout.tsx). */}
      <section data-medium-wide hidden={waiting}>
        <div className="mt-0 mb-4.5 flex items-center justify-between gap-4">
          <h1 className="m-0 font-extrabold text-blue-ink">Add lesson</h1>
          {/* A finger needs about 44px: the tap area grows around the word, which stays where it was. */}
          <Link
            className="font-bold text-blue-ink no-underline hover:underline pointer-coarse:-mx-2 pointer-coarse:-my-2.5 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center pointer-coarse:px-2"
            to={PAGE_PATHS.lessons}
          >
            Cancel
          </Link>
        </div>
        <form
          className="grid grid-cols-[minmax(0,1fr)_18rem] items-start gap-6 [@media(max-width:56rem)]:grid-cols-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return;
            send();
          }}
        >
          <div className="flex flex-col rounded-(--radius) bg-paper p-(--pad) shadow-paper max-sm:p-4.5">
            {failure && <FailureNote title={failure.title} text={failure.text} />}

            <LinkField
              id={`${id}-link`}
              value={transcript.link}
              hidden={!withLink}
              invalid={!!failure?.unreadable || notALink}
              ref={linkBox}
              onChange={(link) => {
                if (failure?.unreadable) clearFailure();
                setTranscript({ ...transcript, link });
              }}
            />

            <WayPanel id={id} transcript={transcript} onChange={setTranscript} onUseLink={useLink} />

            <div
              className={`mt-5 grid items-start gap-4 max-sm:grid-cols-1 ${withLink ? "grid-cols-[auto]" : "grid-cols-[minmax(0,1fr)_auto]"}`}
            >
              {!withLink && (
                <TitleField
                  id={`${id}-title`}
                  value={info.title}
                  required
                  onChange={(title) => setInfo({ ...info, title })}
                />
              )}
              <LevelField level={info.level} onChange={(level) => setInfo({ ...info, level })} />
            </div>

            <section className="mt-6 pt-5 [border-top:1px_dashed_var(--rule)]" aria-labelledby={`${id}-info`}>
              <div className="mt-0 mb-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 id={`${id}-info`} className="m-0 text-base font-black">
                  Lesson info
                </h2>
                <p className="m-0 text-[0.85rem] font-semibold text-ink-soft">
                  {withLink ? "Optional: left empty, it is filled in from the page" : "Optional"}
                </p>
              </div>
              <LessonInfoFields
                draft={info}
                onChange={setInfo}
                errors={{}}
                showLevel={false}
                showTitle={withLink}
                titleRequired={false}
              />
            </section>

            <div className="mt-5.5 flex flex-wrap items-center gap-x-4 gap-y-2.5 pt-5 [border-top:1px_solid_var(--rule)] max-sm:flex-col max-sm:items-stretch max-sm:text-center">
              <Button type="submit" disabled={!ready} aria-describedby={`${id}-missing`} ref={createBox}>
                Create lesson
              </Button>
              <p id={`${id}-missing`} className="m-0 text-[0.88rem] font-semibold text-ink-soft" aria-live="polite">
                {missing ?? "Takes about a minute."}
              </p>
            </div>
          </div>

          <OtherWayCards id={id} transcript={transcript} onChoose={chooseWay} nudge={!!failure?.unreadable} />
        </form>
      </section>
    </>
  );
}
