import { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import { useAiUsage } from "../../api/queries";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { canCreate, freeLessonsStopped, linkFrom, longWord, sourceOf, stillMissing, type OtherWay } from "./create";
import { CreateBar } from "./CreateBar";
import { FormNotes } from "./FormNotes";
import { InfoSection } from "./InfoSection";
import { LinkField } from "./LinkField";
import { OtherWayCards } from "./OtherWayCards";
import { limitsFor, tooLong, waysInstead } from "./tooLong";
import { TooLongNote } from "./TooLongNote";
import { useCreateLesson } from "./useCreateLesson";
import { useLessonDraft } from "./useLessonDraft";
import { WaitingCard } from "./WaitingCard";
import { WayPanel } from "./WayPanel";

export function AddLessonPage() {
  const id = useId();
  const draft = useLessonDraft();
  const { info, setInfo, transcript, setTranscript } = draft;
  const { send, cancel, sending, waiting, failure, refused, clearFailure } = useCreateLesson(draft);
  const usage = useAiUsage().data;
  const tooLongCase = tooLong(transcript, usage, refused);
  const hasLongWord = sourceOf(transcript) === "NONE" && longWord(transcript.words) !== undefined;
  const ready = canCreate(info, transcript) && !freeLessonsStopped(usage) && !tooLongCase && !hasLongWord;
  const withLink = !transcript.otherWay;
  const linkBox = useRef<HTMLInputElement>(null);
  const createBox = useRef<HTMLButtonElement>(null);

  useEffect(() => linkBox.current?.focus(), []);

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

  const cancelAndReturn = () => {
    cancel();
    requestAnimationFrame(() => createBox.current?.focus()); // the Cancel that was pressed is gone
  };

  const keepDraft = () => draft.keep(refused); // for the form's links to S8

  // The form stays mounted while waiting, so a failure keeps everything typed.
  return (
    <>
      {waiting && (
        <WaitingCard
          what={withLink ? transcript.link.replace(/^https?:\/\//, "") : info.title}
          onCancel={sending ? cancelAndReturn : undefined}
        />
      )}
      <section data-medium-wide hidden={waiting}>
        <div className="mb-4.5 flex items-center justify-between gap-4">
          <h1 className="text-[2em] font-extrabold text-blue-ink">Add lesson</h1>
          {/* The negative margins make a bigger tap area without moving the word. */}
          <Link
            className="font-bold text-blue-ink no-underline hover:underline pointer-coarse:-mx-2 pointer-coarse:-my-2.5 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center pointer-coarse:px-2"
            to={PAGE_PATHS.lessons}
            onClick={draft.drop}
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
            <FormNotes usage={usage} failure={failure} onToSettings={keepDraft} />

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

            <WayPanel
              id={id}
              transcript={transcript}
              tooLong={tooLongCase}
              limits={limitsFor(usage)}
              hasLongWord={hasLongWord}
              onChange={setTranscript}
              onUseLink={useLink}
            />
            {tooLongCase && <TooLongNote what={tooLongCase} ownKey={!!usage?.aiKey} onToSettings={keepDraft} />}

            <InfoSection id={id} info={info} withLink={withLink} onChange={setInfo} />

            <CreateBar
              disabled={!ready}
              missing={stillMissing(info, transcript)}
              tooLong={hasLongWord ? "WORDS" : tooLongCase}
              usage={usage}
              onToSettings={keepDraft}
              ref={createBox}
            />
          </div>

          <OtherWayCards
            id={id}
            transcript={transcript}
            onChoose={chooseWay}
            nudge={waysInstead(failure?.unreadable, tooLongCase)}
          />
        </form>
      </section>
    </>
  );
}
