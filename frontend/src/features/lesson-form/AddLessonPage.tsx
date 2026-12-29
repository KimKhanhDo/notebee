// S2 Add lesson (screens.md, "S2 - Add lesson"): one paper card with the lesson page's link and the
// level, then the optional lesson info; on the right, the other ways (a transcript, a PDF or a word
// list), which put their box in place of the link and need a title. "Create lesson" stays faded,
// with what is still missing beside it, until those are filled in; then a waiting card shows while
// AI call 1 makes the notes, and S3 opens while the quiz is made.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, ApiError, UNREADABLE_PAGE_STATUS } from "../../api/client";
import { refresh, useMe } from "../../api/queries";
import honeyPot from "../../assets/honey-pot.png";
import honeybee from "../../assets/honeybee.png";
import {
  canCreate,
  createRequest,
  emptyTranscript,
  linkFrom,
  sourceOf,
  stillMissing,
  type OtherWay,
  type TranscriptDraft,
} from "./create";
import { AlertIcon, LinkIcon } from "./icons";
import { emptyDraft, type LessonInfoDraft } from "./info";
import { LessonInfoFields, LevelField, RequiredStar, TitleField } from "./LessonInfoFields";
import { OtherWayCards, WayPanel } from "./TranscriptInput";

interface Failure {
  title: string;
  text: string;
  unreadable?: boolean; // the page could not be read: the link gets a red outline, two ways a blue one
}

const UNREADABLE_PAGE: Failure = {
  title: "Could not read this page.",
  text: "Paste the transcript or upload a PDF instead.",
  unreadable: true,
};

export function AddLessonPage() {
  const id = useId();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [info, setInfo] = useState<LessonInfoDraft>(emptyDraft);
  const [transcript, setTranscript] = useState<TranscriptDraft>(emptyTranscript);
  const [failure, setFailure] = useState<Failure>();
  const ready = canCreate(info, transcript);
  const missing = stillMissing(info, transcript);
  const withLink = !transcript.otherWay;
  const linkBox = useRef<HTMLInputElement>(null);
  const createBox = useRef<HTMLButtonElement>(null);
  const stop = useRef<AbortController>(undefined);

  // S2-AC11: the form opens on the Link field, so a link can be pasted straight away.
  useEffect(() => linkBox.current?.focus(), []);

  // Each try has its own controller, so a cancelled try that settles late is told apart from a
  // newer one.
  const create = useMutation({
    mutationFn: (attempt: AbortController) => {
      const { body, pdf } = createRequest(info, transcript);
      return api.createLesson(body, pdf, attempt.signal);
    },
    onSuccess: async (lesson, attempt) => {
      await refresh.lessonCreated(queryClient, lesson);
      if (!attempt.signal.aborted) void navigate(`/lessons/${lesson.id}`);
    },
    onError: (err, attempt) => {
      if (attempt.signal.aborted) return; // cancelled: the form is already back
      if (sourceOf(transcript) === "LINK" && err instanceof ApiError && err.status === UNREADABLE_PAGE_STATUS)
        setFailure(UNREADABLE_PAGE);
      else setFailure({ title: "Could not create the lesson.", text: err.message });
    },
  });
  const waiting = create.isPending || create.isSuccess;
  const me = useMe();

  // Reached by its address by someone who may not add lessons (S1 hides "Add lesson" from them).
  if (me.data && !me.data.canAddLessons)
    return (
      <section>
        <h1>Add lesson</h1>
        <p>Only a lesson owner can add lessons.</p>
        <Link to="/lessons">Back to lessons</Link>
      </section>
    );

  // A failure note is about the last try: changing the way clears it.
  const chooseWay = (tab: OtherWay) => {
    setFailure(undefined);
    setTranscript({ ...transcript, otherWay: true, tab });
  };
  const useLink = () => {
    setFailure(undefined);
    setTranscript({ ...transcript, otherWay: false });
    requestAnimationFrame(() => linkBox.current?.focus()); // the button that was pressed is now hidden
  };
  const notALink = transcript.link.trim() !== "" && !linkFrom(transcript.link);

  // S2-AC15: Cancel on the waiting screen stops the request and brings the form back as it was.
  const cancel = () => {
    stop.current?.abort();
    create.reset();
    requestAnimationFrame(() => createBox.current?.focus()); // the Cancel that was pressed is gone
  };

  // The form stays mounted (only hidden) while waiting, so after a failure everything typed is kept.
  return (
    <>
      {waiting && (
        <WaitingCard
          what={withLink ? transcript.link.replace(/^https?:\/\//, "") : info.title}
          onCancel={create.isPending ? cancel : undefined}
        />
      )}
      <section className="add-lesson paper-form" hidden={waiting}>
        <div className="add-lesson__top">
          <h1>Add lesson</h1>
          <Link to="/lessons">Cancel</Link>
        </div>
        <form
          className="add-lesson__cols"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return;
            setFailure(undefined);
            stop.current = new AbortController();
            create.mutate(stop.current);
          }}
        >
          <div className="paper-block add-lesson__card">
            {failure && (
              <div className="add-lesson__alert" role="alert">
                <AlertIcon />
                <p>
                  <strong>{failure.title}</strong> {failure.text}
                </p>
              </div>
            )}

            <div className="add-lesson__link" hidden={!withLink}>
              <label htmlFor={`${id}-link`}>
                Link
                <RequiredStar />
              </label>
              <div className="add-lesson__link-box">
                <LinkIcon />
                <input
                  id={`${id}-link`}
                  value={transcript.link}
                  placeholder="Paste the lesson page, e.g. https://www.bbc.co.uk/learningenglish/..."
                  required={withLink}
                  aria-invalid={!!failure?.unreadable || notALink || undefined}
                  aria-describedby={`${id}-link-hint`}
                  ref={linkBox}
                  onChange={(e) => {
                    if (failure?.unreadable) setFailure(undefined);
                    setTranscript({ ...transcript, link: e.target.value });
                  }}
                />
              </div>
              <p id={`${id}-link-hint`} className="add-lesson__hint">
                The app reads the page and makes the notes and the quiz.
              </p>
            </div>

            <WayPanel id={id} transcript={transcript} onChange={setTranscript} onUseLink={useLink} />

            <div className={withLink ? "add-lesson__needed add-lesson__needed--level-only" : "add-lesson__needed"}>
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

            <section className="add-lesson__info" aria-labelledby={`${id}-info`}>
              <div className="add-lesson__info-head">
                <h2 id={`${id}-info`}>Lesson info</h2>
                <p>{withLink ? "Optional: left empty, it is filled in from the page" : "Optional"}</p>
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

            <div className="add-lesson__go">
              <button
                type="submit"
                className="button"
                disabled={!ready}
                aria-describedby={`${id}-missing`}
                ref={createBox}
              >
                Create lesson
              </button>
              <p id={`${id}-missing`} aria-live="polite">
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

// While AI call 1 makes the notes: the bee, the heading under a yellow highlighter, what the notes
// are made from, and a honey pot rolling along a track. No steps or percentage: the app cannot know
// how far the AI has got. Cancel goes back to the form.
// Cancel only while the notes are being made: once the lesson exists, it is opening.
function WaitingCard({ what, onCancel }: { what: string; onCancel?: () => void }) {
  return (
    <section className="paper-block add-lesson-wait" role="status">
      <img className="add-lesson-wait__bee" src={honeybee} alt="" width={120} height={120} />
      <h1>
        <span className="add-lesson-wait__swipe">Making your notes...</span>
      </h1>
      <p>This can take up to a minute. The lesson opens when the notes are ready.</p>
      {what && <span className="add-lesson-wait__what">{what}</span>}
      <div className="honey-bar" aria-hidden="true">
        <span className="honey-bar__track">
          <span className="honey-bar__honey" />
        </span>
        <img className="honey-bar__pot" src={honeyPot} alt="" width={34} height={34} />
      </div>
      {onCancel && (
        <button type="button" className="button button--quiet button--small add-lesson-wait__cancel" onClick={onCancel}>
          Cancel
        </button>
      )}
    </section>
  );
}
