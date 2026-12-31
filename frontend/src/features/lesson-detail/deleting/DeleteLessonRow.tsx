import { useRef, useState } from "react";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import type { Lesson } from "../../../types";
import { DeleteLessonAsk } from "./DeleteLessonAsk";

interface Props {
  lesson: Lesson;
  disabled: boolean;
}

export function DeleteLessonRow({ lesson, disabled }: Props) {
  const [asking, setAsking] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  function keep() {
    setAsking(false);
    button.current?.focus();
  }

  return (
    <div className="mt-7 flex flex-col border-t border-rule pt-5 md:items-start">
      <Button
        variant="dangerOnHover"
        size="small"
        className="pointer-coarse:min-h-11"
        onClick={() => setAsking(true)}
        disabled={disabled}
        ref={button}
      >
        <Icon name="trash" />
        Delete lesson
      </Button>
      {asking && <DeleteLessonAsk lesson={lesson} onKeep={keep} />}
    </div>
  );
}
