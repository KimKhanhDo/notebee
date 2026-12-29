// Vocabulary in S3 edit mode: edit, add and delete words. Each change is saved at once;
// "Done" then makes questions for the changed words (screens.md, "S3 - Lesson detail").
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { refresh } from "../../api/queries";
import { Icon } from "../../components/Icon";
import { groupVocab } from "../../lib/lesson";
import type { Lesson, VocabEntry, VocabInput } from "../../types";
import { AddLine } from "./AddLine";
import { DeleteWordAsk } from "./DeleteWordAsk";
import { WordForm } from "./WordForm";
import { WordRow } from "./WordRow";
import { wordChanges } from "./words";
import { WordTable } from "./WordTable";

interface Props {
  lesson: Lesson;
  onFormOpenChange: (open: boolean) => void; // "Done" waits while a word form is open
  onBusyChange: (busy: boolean) => void; // "Cancel" waits while a word is being saved or deleted
}

type Open = { kind: "edit"; id: string } | { kind: "add" } | { kind: "delete"; id: string } | null;

// A line under or above the word tables, saying where the quiz stands.
const NOTE =
  "mx-0 flex items-center gap-2.5 text-[0.88rem] font-semibold text-ink-soft [&_svg]:size-4 [&_svg]:flex-none";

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
        <p className={`${NOTE} mt-0 mb-4.5`}>
          <Icon name="clock" />
          This lesson has no quiz yet. Press Done, then Create quiz.
        </p>
      )}
      {groups.map((g, i) => (
        <WordTable
          key={g.name}
          headingId={`edit-group-${i}`}
          name={g.name}
          words={g.entries.length}
          className={i > 0 ? "mt-10" : undefined}
        >
          {g.entries.map((v) => (
            <WordRow
              key={v.id}
              word={v}
              form={open?.kind === "edit" && open.id === v.id ? form(v) : undefined}
              notInQuiz={stale.has(v.id)}
              busy={busy}
              onEdit={() => setOpen({ kind: "edit", id: v.id })}
              onDelete={() => setOpen({ kind: "delete", id: v.id })}
              deleteAsk={
                open?.kind === "delete" && open.id === v.id ? (
                  <DeleteWordAsk
                    term={v.term}
                    deleting={remove.isPending}
                    error={remove.error?.message}
                    onDelete={() => remove.mutate(v.id)}
                    onKeep={() => {
                      remove.reset();
                      setOpen(null);
                    }}
                  />
                ) : undefined
              }
            />
          ))}
        </WordTable>
      ))}

      {open?.kind === "add" ? (
        form()
      ) : (
        <AddLine
          className={groups.length > 0 ? "mt-10" : "mt-4"}
          disabled={busy}
          onClick={() => setOpen({ kind: "add" })}
        >
          Add word
        </AddLine>
      )}
      {stale.size > 0 && lesson.status === "READY" && (
        <p className={`${NOTE} mt-3.5 mb-0`}>
          <Icon name="clock" />
          Words marked &quot;Not in quiz yet&quot; were changed or added. Their old questions are hidden; new ones are
          made when you press Done.
        </p>
      )}
    </>
  );
}
