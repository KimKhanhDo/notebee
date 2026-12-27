// S3 Lesson detail (screens.md, "S3 - Lesson detail"): read mode (one lesson card with the media
// and "Jump to", then the parts), and edit mode in three tabs. A new lesson opens while its quiz is made and changes to "Start quiz"
// by itself. "Done" saves the info and makes questions for edited and new words. Only the lesson
// owner sees the controls that change the lesson or make its questions.
import { useMutation, useQuery, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Icon } from "../../components/Icon";
import { playerSource } from "../../lib/lesson";
import { api, ApiError } from "../../api/client";
import { lessonQuery, refresh } from "../../api/queries";
import type { Lesson } from "../../types";
import { draftFromLesson, infoChanges, validateInfo, type InfoErrors, type LessonInfoDraft } from "../lesson-form/info";
import { LessonInfoFields } from "../lesson-form/LessonInfoFields";
import { notesChanges, notesDraftFromLesson, type NotesDraft } from "./notes";
import { AudioPlayer, useAudio } from "./AudioPlayer";
import { DiscardAsk } from "./DiscardAsk";
import { EditTabs } from "./EditTabs";
import { JumpBar, JumpRow, useJumpState, type Part } from "./JumpNav";
import { GrammarFields, SummaryField, TipsField } from "./NotesFields";
import { Grammar, LessonInfo, Section, Tips, Transcript, VideoPlayer, VocabText, Vocabulary } from "./sections";
import "./lesson-detail.css";
import { VocabEditor } from "./VocabEditor";
import { notInQuiz } from "./words";
import { Loading } from "../../components/Loading";

export function LessonDetailPage() {
  const { id = "" } = useParams();
  const lesson = useQuery({
    ...lessonQuery(id),
    // While the first quiz is being made, check again until it is READY or FAILED.
    refetchInterval: (q) => (q.state.data?.status === "GENERATING_QUIZ" ? 2000 : false),
  });
  useListRefreshOnStatusChange(lesson.data?.status);

  if (lesson.isPending) return <Loading />;

  if (lesson.isError) {
    const missing = lesson.error instanceof ApiError && lesson.error.status === 404;
    return (
      <div role="alert">
        <p>{missing ? "This lesson does not exist." : `Could not load lesson: ${lesson.error.message}`}</p>
        {missing ? (
          <Link to="/lessons">Back to lessons</Link>
        ) : (
          <button type="button" onClick={() => lesson.refetch()}>
            Try again
          </button>
        )}
      </div>
    );
  }

  return <LessonView lesson={lesson.data} />;
}

// When a checked lesson's status changes (GENERATING_QUIZ to READY or FAILED), S1's cards are out of date.
function useListRefreshOnStatusChange(status: Lesson["status"] | undefined) {
  const queryClient = useQueryClient();
  const previous = useRef(status);
  useEffect(() => {
    if (previous.current && status && previous.current !== status) void refresh.lessonStatusChanged(queryClient);
    previous.current = status;
  }, [status, queryClient]);
}

type EditTab = "info" | "notes" | "words";

function LessonView({ lesson }: { lesson: Lesson }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<LessonInfoDraft | null>(null); // set while in edit mode
  const [notes, setNotes] = useState<NotesDraft | null>(null); // summary, grammar, tips; set with draft
  const [errors, setErrors] = useState<InfoErrors>({});
  const [wordFormOpen, setWordFormOpen] = useState(false);
  const [wordBusy, setWordBusy] = useState(false); // a word is being saved or deleted
  const [tab, setTab] = useState<EditTab>("info");
  const [askingDiscard, setAskingDiscard] = useState<{ infoOrNotes: boolean; wordForm: boolean } | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  // AI call 2: first quiz ("Create quiz") and new questions for changed words ("Done", "Try again").
  const generate = useMutation({
    mutationFn: () => api.generateQuiz(lesson.id),
    onSuccess: (res) => void refresh.lessonSaved(queryClient, res.lesson),
    // The server may have marked the lesson FAILED; show its status.
    onError: () => void refresh.lessonChanged(queryClient, lesson.id),
  });

  // "Done": the lesson info and the notes go in one PATCH.
  const save = useMutation({
    mutationFn: ({ info, notes: notesDraft }: { info: LessonInfoDraft; notes: NotesDraft }) => {
      const changes = { ...infoChanges(lesson, info), ...notesChanges(lesson, notesDraft) };
      return Object.keys(changes).length ? api.updateLesson(lesson.id, changes) : Promise.resolve(lesson);
    },
    onSuccess: (updated) => {
      void refresh.lessonInfoSaved(queryClient, updated);
      setDraft(null);
      setNotes(null);
      // Questions only for edited and new words; the quiz stays available meanwhile.
      if (updated.status === "READY" && updated.staleVocabIds.length > 0) generate.mutate();
    },
  });

  function startEditing() {
    setWordFormOpen(false);
    setWordBusy(false);
    generate.reset();
    save.reset();
    setErrors({});
    setTab("info");
    setDraft(draftFromLesson(lesson));
    setNotes(notesDraftFromLesson(lesson));
  }

  function done() {
    if (!draft || !notes) return;
    const found = validateInfo(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate({ info: draft, notes });
    else setTab("info"); // the errors are on the Lesson info tab
  }

  // "Cancel": leave edit mode without saving the lesson info and notes. Words are saved one by one,
  // so there is nothing of theirs to undo; a word form left open loses what was typed in it. Like
  // "Done", leaving makes questions for the words edited or added meanwhile.
  function leaveEditing() {
    setAskingDiscard(null);
    setWordFormOpen(false);
    setErrors({});
    setDraft(null);
    setNotes(null);
    if (lesson.status === "READY" && lesson.staleVocabIds.length > 0) generate.mutate();
  }
  function cancel() {
    if (!draft || !notes) return;
    const changed = Object.keys({ ...infoChanges(lesson, draft), ...notesChanges(lesson, notes) }).length > 0;
    if (changed || wordFormOpen) setAskingDiscard({ infoOrNotes: changed, wordForm: wordFormOpen });
    else leaveEditing();
  }
  const keepEditing = useCallback(() => {
    setAskingDiscard(null);
    cancelButton.current?.focus();
  }, []);

  if (!draft || !notes) return <ReadView lesson={lesson} generate={generate} onEdit={startEditing} />;

  return (
    <article className="lesson-detail lesson-detail--edit paper-form">
      <div className="edit-head">
        <h1>Edit lesson</h1>
        <span className="edit-head__title">{lesson.title}</span>
        <div className="edit-head__buttons">
          <button
            type="button"
            className="button button--quiet"
            onClick={cancel}
            disabled={save.isPending || wordBusy}
            ref={cancelButton}
          >
            Cancel
          </button>
          <button type="button" className="button" onClick={done} disabled={wordFormOpen || save.isPending}>
            {save.isPending ? "Saving..." : "Done"}
          </button>
        </div>
      </div>
      {askingDiscard && (
        <DiscardAsk
          infoOrNotes={askingDiscard.infoOrNotes}
          wordForm={askingDiscard.wordForm}
          onKeep={keepEditing}
          onDiscard={leaveEditing}
        />
      )}
      {wordFormOpen && (
        <p className="edit-head__hint">
          <Icon name="info" />
          Save or cancel the word you are editing before pressing Done.
        </p>
      )}
      {save.isError && (
        <p className="notice notice--error" role="alert">
          <Icon name="alert" />
          Could not save the lesson: {save.error.message}
        </p>
      )}
      <EditTabs
        current={tab}
        onChange={(key) => setTab(key as EditTab)}
        tabs={[
          {
            key: "info",
            label: "Lesson info",
            panel: <LessonInfoFields draft={draft} onChange={setDraft} errors={errors} />,
          },
          {
            key: "notes",
            label: "Notes",
            panel: (
              <div className="notes-fields">
                <SummaryField draft={notes} onChange={setNotes} />
                <GrammarFields draft={notes} onChange={setNotes} />
                <TipsField draft={notes} onChange={setNotes} />
              </div>
            ),
          },
          {
            key: "words",
            label: "Words",
            count: lesson.vocab.length,
            panel: <VocabEditor lesson={lesson} onFormOpenChange={setWordFormOpen} onBusyChange={setWordBusy} />,
          },
        ]}
      />
    </article>
  );
}

interface ReadProps {
  lesson: Lesson;
  generate: UseMutationResult<Awaited<ReturnType<typeof api.generateQuiz>>, Error, void>;
  onEdit: () => void;
}

function ReadView({ lesson, generate, onEdit }: ReadProps) {
  const owner = lesson.canEdit;
  const hasQuiz = lesson.status === "READY";
  const generating = generate.isPending || lesson.status === "GENERATING_QUIZ";
  const stale = lesson.staleVocabIds.length;
  const source = lesson.media ? playerSource(lesson.media) : undefined;
  const audio = useAudio(source?.kind === "audio" ? source.src : undefined);
  const rowRef = useRef<HTMLElement>(null);

  // Built once per lesson, so the audio's time ticking does not redraw the transcript and tables.
  const parts = useMemo(() => lessonParts(lesson), [lesson]);
  const jump = useJumpState(rowRef, parts);
  const side = parts.filter((p) => p.id === "grammar" || p.id === "tips");
  const main = parts.filter((p) => !side.includes(p));

  return (
    <article className="lesson-detail">
      <header className="block lesson-card">
        <div className="lesson-card__top">
          <div className="lesson-card__head">
            <div className="lesson-card__text">
              <LessonInfo lesson={lesson} />
              <h1>{lesson.title}</h1>
              {lesson.description && <p className="lesson-card__description">{lesson.description}</p>}
            </div>
            <div className="lesson-card__actions">
              {owner && (
                <button type="button" className="button button--quiet" onClick={onEdit} disabled={generating}>
                  <Icon name="edit" />
                  Edit
                </button>
              )}
              {hasQuiz ? (
                <Link className="button" to={`/lessons/${lesson.id}/quiz`}>
                  Start quiz
                </Link>
              ) : (
                owner && (
                  <button type="button" className="button" onClick={() => generate.mutate()} disabled={generating}>
                    {generating && <span className="spinner spinner--on-blue" aria-hidden="true" />}
                    {generating ? "Creating quiz..." : "Create quiz"}
                  </button>
                )
              )}
            </div>
          </div>

          {owner && !hasQuiz && !generating && (generate.isError || lesson.status === "FAILED") && (
            <p className="notice notice--error" role="alert">
              <Icon name="alert" />
              <span>
                Quiz failed: could not create the quiz.{generate.isError && ` ${generate.error.message}`} Press
                &quot;Create quiz&quot; to try again.
              </span>
            </p>
          )}

          {owner && hasQuiz && (stale > 0 || generate.isPending) && (
            <div className={generate.isPending ? "notice notice--wait" : "notice"} role="status">
              {generate.isPending ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <p>
                    Making new questions for {stale === 1 ? "1 word" : `${stale} words`}... The quiz works meanwhile,
                    without them.
                  </p>
                </>
              ) : (
                <>
                  <Icon name="info" />
                  <p>
                    {notInQuiz(
                      lesson.vocab.filter((v) => lesson.staleVocabIds.includes(v.id)).map((v) => v.term),
                      stale,
                    )}
                    {generate.isError && ` Could not make them: ${generate.error.message}`}
                  </p>
                  <button
                    type="button"
                    className="button button--quiet button--small"
                    onClick={() => generate.mutate()}
                  >
                    Try again
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {source?.kind === "audio" && (
          <div className="lesson-card__media lesson-card__media--audio">
            <AudioPlayer audio={audio} src={source.src} title={lesson.title} />
          </div>
        )}
        {lesson.media && source?.kind !== "audio" && (
          <div className="lesson-card__media">
            <VideoPlayer media={lesson.media} title={lesson.title} />
          </div>
        )}

        {parts.length > 0 && <JumpRow parts={parts} rowRef={rowRef} onJump={jump.jump} />}
      </header>

      {parts.length > 0 && (
        <JumpBar
          parts={parts}
          shown={jump.shown}
          active={jump.active}
          audio={source?.kind === "audio" ? audio : undefined}
          onJump={jump.jump}
        />
      )}

      <div className="lesson-parts">
        {main.map((p) => (
          <Section key={p.id} id={p.id} title={p.label}>
            {p.content}
          </Section>
        ))}
        {side.length > 0 && (
          <div className="lesson-parts__side">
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

// The parts in screens.md's order; a part with nothing in it is left out (S3-AC1).
function lessonParts(lesson: Lesson): (Part & { content: ReactNode })[] {
  const terms = lesson.vocab.map((v) => v.term);
  const parts: (Part & { content: ReactNode })[] = [];
  if (lesson.summary)
    parts.push({
      id: "summary",
      label: "Summary",
      content: (
        <p className="lesson-summary">
          <VocabText text={lesson.summary} terms={terms} />
        </p>
      ),
    });
  if (lesson.transcript.length > 0)
    parts.push({
      id: "transcript",
      label: "Transcript",
      content: <Transcript segments={lesson.transcript} terms={terms} />,
    });
  if (lesson.vocab.length > 0)
    parts.push({ id: "vocabulary", label: "Vocabulary", content: <Vocabulary vocab={lesson.vocab} /> });
  if (lesson.grammar.length > 0)
    parts.push({ id: "grammar", label: "Grammar", content: <Grammar points={lesson.grammar} /> });
  if (lesson.tips.length > 0) parts.push({ id: "tips", label: "Study tips", content: <Tips tips={lesson.tips} /> });
  return parts;
}
