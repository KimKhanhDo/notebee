import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { api } from "../../../api/client";
import { refresh } from "../../../api/queries";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { LessonInfoFields } from "../../../components/LessonInfoFields";
import {
  draftFromLesson,
  infoChanges,
  validateInfo,
  type InfoErrors,
  type LessonInfoDraft,
} from "../../../lib/lessonInfo";
import type { Lesson } from "../../../types";
import { DeleteLessonRow } from "../deleting/DeleteLessonRow";
import { DiscardAsk } from "./DiscardAsk";
import { EditTabs } from "./EditTabs";
import { notesChanges, notesDraftFromLesson, type NotesDraft } from "./notes";
import { GrammarFields, SummaryField, TipsField } from "./NotesFields";
import { Notice } from "../Notice";
import { VocabEditor } from "./VocabEditor";

type EditTab = "info" | "notes" | "words";

interface Props {
  lesson: Lesson;
  onLeave: (latest: Lesson) => void;
}

export function EditView({ lesson, onLeave }: Props) {
  const queryClient = useQueryClient();
  // EditView is mounted when editing starts, so each edit starts from the saved lesson.
  const [draft, setDraft] = useState<LessonInfoDraft>(() => draftFromLesson(lesson));
  const [notes, setNotes] = useState<NotesDraft>(() => notesDraftFromLesson(lesson)); // summary, grammar, tips
  const [errors, setErrors] = useState<InfoErrors>({});
  const [wordFormOpen, setWordFormOpen] = useState(false);
  const [wordBusy, setWordBusy] = useState(false); // a word is being saved or deleted
  const [tab, setTab] = useState<EditTab>("info");
  const [askingDiscard, setAskingDiscard] = useState<{ infoOrNotes: boolean; wordForm: boolean } | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  const save = useMutation({
    mutationFn: ({ info, notes: notesDraft }: { info: LessonInfoDraft; notes: NotesDraft }) => {
      const changes = { ...infoChanges(lesson, info), ...notesChanges(lesson, notesDraft) };
      return Object.keys(changes).length ? api.updateLesson(lesson.id, changes) : Promise.resolve(lesson);
    },
    onSuccess: (updated) => {
      void refresh.lessonInfoSaved(queryClient, updated);
      onLeave(updated);
    },
  });

  function done() {
    const found = validateInfo(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate({ info: draft, notes });
    else setTab("info"); // the errors are on the Lesson info tab
  }

  // Words are saved one by one, so "Cancel" has nothing of theirs to undo.
  function cancel() {
    const changed = Object.keys({ ...infoChanges(lesson, draft), ...notesChanges(lesson, notes) }).length > 0;
    if (changed || wordFormOpen) setAskingDiscard({ infoOrNotes: changed, wordForm: wordFormOpen });
    else onLeave(lesson);
  }
  const keepEditing = useCallback(() => {
    setAskingDiscard(null);
    cancelButton.current?.focus();
  }, []);

  return (
    <article className="flex flex-col gap-[18px]" data-lesson-wide>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-xl font-black">Edit lesson</h1>
        <span className="font-bold text-ink-soft">{lesson.title}</span>
        <div className="ml-auto flex gap-2.5">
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
          onDiscard={() => onLeave(lesson)}
        />
      )}
      {wordFormOpen && (
        <p className="-mt-1.5 flex items-center justify-end gap-2.5 text-[0.88rem] font-semibold text-ink-soft max-sm:justify-start [&_svg]:size-4 [&_svg]:flex-none">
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
            panel: (
              <>
                <LessonInfoFields draft={draft} onChange={setDraft} errors={errors} />
                <DeleteLessonRow lesson={lesson} disabled={save.isPending || wordBusy} />
              </>
            ),
          },
          {
            key: "notes",
            label: "Notes",
            panel: (
              <div className="grid gap-6.5">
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
