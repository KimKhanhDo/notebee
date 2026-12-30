// S2 Add lesson (screens.md, "S2 - Add lesson"): one paper card with the lesson page's link and the
// level, then the optional lesson info; on the right, the other ways (a transcript, a PDF or a word
// list), which put their box in place of the link and need a title. "Create lesson" stays faded,
// with what is still missing beside it, until those are filled in; then a waiting card shows while
// AI call 1 makes the notes, and S3 opens while the quiz is made.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "../../api/client";
import { ApiError } from "../../api/http";
import { refresh, useMe } from "../../api/queries";
import { HTTP_STATUS } from "../../constants/http";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { Button } from "../../components/Button";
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
import { TitleField } from "../../components/Field";
import { AlertIcon } from "./icons";
import { emptyDraft, type LessonInfoDraft } from "../../lib/lessonInfo";
import { LessonInfoFields } from "../../components/LessonInfoFields";
import { LevelField } from "../../components/LevelField";
import { LinkField } from "./LinkField";
import { OtherWayCards } from "./OtherWayCards";
import { WaitingCard } from "./WaitingCard";
import { WayPanel } from "./WayPanel";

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
      if (!attempt.signal.aborted) void navigate(PAGE_PATHS.lesson(lesson.id));
    },
    onError: (err, attempt) => {
      if (attempt.signal.aborted) return; // cancelled: the form is already back
      if (sourceOf(transcript) === "LINK" && err instanceof ApiError && err.status === HTTP_STATUS.UNPROCESSABLE_ENTITY)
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
        <Link to={PAGE_PATHS.lessons}>Back to lessons</Link>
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
      {/* "data-medium-wide" gives the page a little more room than most (routes.tsx). */}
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
            setFailure(undefined);
            stop.current = new AbortController();
            create.mutate(stop.current);
          }}
        >
          <div className="flex flex-col rounded-(--radius) bg-paper p-(--pad) shadow-paper max-sm:p-4.5">
            {failure && (
              // The sign sits level with the first line of the message.
              <div
                className="mt-0 mb-4.5 flex items-start gap-3.5 rounded-sm bg-red-tint px-4.5 py-3.5 text-[0.92rem] text-ink [&_svg]:size-[22px] [&_svg]:flex-none [&_svg]:text-red-pen"
                role="alert"
              >
                <AlertIcon />
                <p className="m-0 leading-5.5">
                  <strong className="block font-extrabold text-red-pen">{failure.title}</strong> {failure.text}
                </p>
              </div>
            )}

            <LinkField
              id={`${id}-link`}
              value={transcript.link}
              hidden={!withLink}
              invalid={!!failure?.unreadable || notALink}
              ref={linkBox}
              onChange={(link) => {
                if (failure?.unreadable) setFailure(undefined);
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
