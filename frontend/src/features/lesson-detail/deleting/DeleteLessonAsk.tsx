import { useEffect, useRef } from "react";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { OverlayCard } from "../../../components/OverlayCard";
import type { Lesson } from "../../../types";
import { useDeleteLesson } from "./useDeleteLesson";

interface Props {
  lesson: Lesson;
  // The caller gives the focus back.
  onKeep: () => void;
}

export function DeleteLessonAsk({ lesson, onKeep }: Props) {
  const remove = useDeleteLesson(lesson.id);
  const deleteButton = useRef<HTMLButtonElement>(null);

  // The button lost the focus by being disabled, and is enabled again only after this render.
  useEffect(() => {
    if (remove.isError) deleteButton.current?.focus();
  }, [remove.isError]);

  function keep() {
    // While deleting, it is too late to keep the lesson.
    if (!remove.isPending) onKeep();
  }

  return (
    <OverlayCard
      place="centred"
      role="alertdialog"
      title="Delete this lesson?"
      text={
        <>
          <p className="mb-2.5">
            <b className="text-ink">{lesson.title}</b> and its notes, words and quiz will be gone for good.
            {lesson.shareToken && " Friends you shared it with will lose it too."} You cannot undo this.
          </p>
          <p>Your streak and learned words stay.</p>
        </>
      }
      picture={
        <span className="mx-auto mb-3 grid size-14 place-items-center rounded-pill bg-red-tint text-red-pen [&_svg]:size-6.5">
          <Icon name="trash" />
        </span>
      }
      onClose={keep}
    >
      {remove.isError && (
        <p
          className="-mt-1.5 mb-5 flex items-center justify-center gap-2 text-sm font-bold text-red-pen [&_svg]:size-4.5 [&_svg]:flex-none"
          role="alert"
        >
          <Icon name="alert" />
          Could not delete the lesson. Try again.
        </p>
      )}
      <div className="flex justify-center gap-2.5">
        <Button variant="quiet" size="compact" className="max-md:flex-1" onClick={keep} disabled={remove.isPending}>
          Keep lesson
        </Button>
        <Button
          variant="danger"
          size="compact"
          className="max-md:flex-1"
          onClick={() => remove.mutate()}
          disabled={remove.isPending}
          ref={deleteButton}
        >
          {remove.isPending ? "Deleting..." : "Delete lesson"}
        </Button>
      </div>
    </OverlayCard>
  );
}
