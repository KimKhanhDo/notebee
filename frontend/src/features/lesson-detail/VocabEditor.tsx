// Vocabulary in S3 edit mode: edit, add and delete words. Each change is saved at once;
// "Done" then makes questions for the changed words (screens.md, "S3 - Lesson detail").
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { refresh } from "../../api/queries";
import { Icon } from "../../components/Icon";
import { groupVocab, partOfSpeechLabel } from "../../lib/lesson";
import type { Lesson, VocabEntry, VocabInput } from "../../types";
import { wordCount } from "./words";
import { WordForm } from "./WordForm";

// Only the fields that changed, so an unchanged word keeps its questions.
export function wordChanges(word: VocabEntry, input: VocabInput): Partial<VocabInput> {
  const out: Partial<VocabInput> = {};
  for (const key of ["term", "partOfSpeech", "meaning", "exampleExtra", "groupName"] as const)
    if (input[key] !== word[key]) Object.assign(out, { [key]: input[key] });
  if ((input.exampleFromLesson ?? "") !== (word.exampleFromLesson ?? ""))
    out.exampleFromLesson = input.exampleFromLesson ?? "";
  return out;
}

interface Props {
  lesson: Lesson;
  onFormOpenChange: (open: boolean) => void; // "Done" waits while a word form is open
  onBusyChange: (busy: boolean) => void; // "Cancel" waits while a word is being saved or deleted
}

type Open = { kind: "edit"; id: string } | { kind: "add" } | { kind: "delete"; id: string } | null;

export function VocabEditor({ lesson, onFormOpenChange, onBusyChange }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpenState] = useState<Open>(null);
  const setOpen = (o: Open) => {
    setOpenState(o);
    onFormOpenChange(o !== null);
  };
  const reloadLesson = () => refresh.lessonChanged(queryClient, lesson.id);

  const save = useMutation({
    mutationFn: async ({ word, input }: { word?: VocabEntry; input: VocabInput }) => {
      if (!word) return api.addVocab(lesson.id, input);
      const changes = wordChanges(word, input);
      return Object.keys(changes).length ? api.updateVocab(word.id, changes) : word;
    },
    onSuccess: async () => {
      await reloadLesson();
      setOpen(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteVocab(id),
    onSuccess: async () => {
      await reloadLesson();
      setOpen(null);
    },
  });

  // Leaving edit mode reads the lesson's stale words, which are up to date only once a save is done.
  const working = save.isPending || remove.isPending;
  useEffect(() => {
    onBusyChange(working);
  }, [working, onBusyChange]);

  const groups = groupVocab(lesson.vocab);
  const groupNames = groups.map((g) => g.name);
  const withLessonExample = lesson.transcript.length > 0;
  // Only a lesson with a quiz marks single words: without one, no word is in a quiz, and one line says so.
  const stale = new Set(lesson.status === "READY" ? lesson.staleVocabIds : []);
  const busy = open !== null;

  const form = (word?: VocabEntry) => (
    <WordForm
      word={word}
      groups={groupNames}
      withLessonExample={withLessonExample}
      ready={lesson.status === "READY"}
      saving={save.isPending}
      error={save.error?.message}
      onSave={(input) => save.mutate({ word, input })}
      onCancel={() => {
        save.reset();
        setOpen(null);
      }}
    />
  );

  return (
    <>
      {lesson.status === "FAILED" && (
        <p className="edit-note edit-note--top">
          <Icon name="clock" />
          This lesson has no quiz yet. Press Done, then Create quiz.
        </p>
      )}
      {groups.map((g, i) => (
        <div key={g.name} className="vocab-group">
          <div className="vocab-group__head">
            <h3 id={`edit-group-${i}`}>{g.name}</h3>
            <span className="vocab-group__count">{wordCount(g.entries.length)}</span>
          </div>
          <div className="table-scroll">
            <table className="vocab-table vocab-table--edit" aria-labelledby={`edit-group-${i}`}>
              <thead>
                <tr>
                  <th scope="col">Word / phrase</th>
                  <th scope="col">Word type</th>
                  <th scope="col">Meaning</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {g.entries.map((v) =>
                  open?.kind === "edit" && open.id === v.id ? (
                    <tr key={v.id}>
                      <td colSpan={4}>{form(v)}</td>
                    </tr>
                  ) : (
                    <tr key={v.id}>
                      <th scope="row">
                        <span className="vocab-word vocab-word--edit">
                          <strong>{v.term}</strong>
                          {stale.has(v.id) && (
                            <span className="not-in-quiz">
                              <Icon name="clock" />
                              Not in quiz yet
                            </span>
                          )}
                        </span>
                      </th>
                      <td className="vocab-table__type">{partOfSpeechLabel(v.partOfSpeech)}</td>
                      <td className="vocab-table__meaning" lang="vi">
                        {v.meaning}
                      </td>
                      <td className="vocab-actions">
                        {open?.kind === "delete" && open.id === v.id ? (
                          <div role="group" aria-label={`Delete ${v.term}?`} className="vocab-actions__confirm">
                            <p>Delete "{v.term}"? Past answers are kept.</p>
                            {remove.isError && <p role="alert">{remove.error.message}</p>}
                            <button
                              type="button"
                              className="button button--small button--danger"
                              onClick={() => remove.mutate(v.id)}
                              disabled={remove.isPending}
                            >
                              {remove.isPending ? "Deleting..." : "Delete"}
                            </button>
                            <button
                              type="button"
                              className="button button--quiet button--small"
                              onClick={() => {
                                remove.reset();
                                setOpen(null);
                              }}
                              disabled={remove.isPending}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="button button--quiet button--small"
                              aria-label={`Edit ${v.term}`}
                              disabled={busy}
                              onClick={() => setOpen({ kind: "edit", id: v.id })}
                            >
                              <Icon name="edit" />
                              <span className="vocab-actions__text">Edit</span>
                            </button>
                            <button
                              type="button"
                              className="button button--quiet button--small button--danger-quiet"
                              aria-label={`Delete ${v.term}`}
                              disabled={busy}
                              onClick={() => setOpen({ kind: "delete", id: v.id })}
                            >
                              <Icon name="trash" />
                              <span className="vocab-actions__text">Delete</span>
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {open?.kind === "add" ? (
        form()
      ) : (
        <button type="button" className="add-line" disabled={busy} onClick={() => setOpen({ kind: "add" })}>
          <Icon name="add" />
          Add word
        </button>
      )}
      {stale.size > 0 && lesson.status === "READY" && (
        <p className="edit-note">
          <Icon name="clock" />
          Words marked &quot;Not in quiz yet&quot; were changed or added. Their old questions are hidden; new ones are
          made when you press Done.
        </p>
      )}
    </>
  );
}
