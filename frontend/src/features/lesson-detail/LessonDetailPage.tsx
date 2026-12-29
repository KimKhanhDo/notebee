// S3 Lesson detail (screens.md, "S3 - Lesson detail"): read mode (ReadView), and edit mode in three
// tabs. A new lesson opens while its quiz is made and changes to "Start quiz" by itself. "Done" saves
// the info and makes questions for edited and new words. Only the lesson owner sees the controls that
// change the lesson or make its questions.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Icon } from "../../components/Icon";
import { api, ApiError } from "../../api/client";
import { lessonQuery, refresh } from "../../api/queries";
import type { Lesson } from "../../types";
import { draftFromLesson, infoChanges, validateInfo, type InfoErrors, type LessonInfoDraft } from "../lesson-form/info";
import { LessonInfoFields } from "../lesson-form/LessonInfoFields";
import { notesChanges, notesDraftFromLesson, type NotesDraft } from "./notes";
import { DiscardAsk } from "./DiscardAsk";
import { EditTabs } from "./EditTabs";
import { GrammarFields, SummaryField, TipsField } from "./NotesFields";
import { Notice } from "./Notice";
import { ReadView } from "./ReadView";
import "./lesson-detail.css";
import { VocabEditor } from "./VocabEditor";
import { Loading } from "../../components/Loading";
import { Button } from "../../components/Button";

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
    <article className="lesson-detail lesson-detail--edit" data-lesson-wide>
      <div className="edit-head">
        <h1>Edit lesson</h1>
        <span className="edit-head__title">{lesson.title}</span>
        <div className="edit-head__buttons">
          <Button variant="quiet" onClick={cancel} disabled={save.isPending || wordBusy} ref={cancelButton}>
            Cancel
          </Button>
          <Button onClick={done} disabled={wordFormOpen || save.isPending}>
            {save.isPending ? "Saving..." : "Done"}
          </Button>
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
        <Notice tone="error">
          <Icon name="alert" />
          Could not save the lesson: {save.error.message}
        </Notice>
      )}
      <EditTabs
        current={tab}
        onChange={setTab}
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
