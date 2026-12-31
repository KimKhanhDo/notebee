import { useRef, useState } from "react";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { useEscape } from "../../../components/useEscape";
import { useOutside } from "../../../components/useOutside";
import type { Lesson } from "../../../types";
import { DeleteLessonAsk } from "../deleting/DeleteLessonAsk";

const MORE_BUTTON = "h-9 min-h-9! w-9 px-0! py-0! max-sm:w-11 [&_svg]:size-4.5!";
// Inside the menu's clipped corners a focus ring outside the item would not show.
const ITEM =
  "flex h-11 w-max cursor-pointer items-center gap-1.5 px-4 text-[0.88rem] font-bold text-red-pen focus-visible:shadow-[inset_0_0_0_2px_var(--blue)]! hover:not-disabled:bg-red-tint disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[15px]";

interface Props {
  lesson: Lesson;
  generating: boolean;
}

export function MoreMenu({ lesson, generating }: Props) {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useOutside(menu, open, () => setOpen(false));
  useEscape(open, () => {
    setOpen(false);
    button.current?.focus();
  });

  function ask() {
    setOpen(false);
    setAsking(true);
  }

  function keep() {
    setAsking(false);
    button.current?.focus();
  }

  return (
    <>
      <div ref={menu} className="relative flex-none">
        <Button
          variant="quiet"
          className={MORE_BUTTON}
          aria-label="More"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          ref={button}
        >
          <Icon name="more" />
        </Button>
        {open && (
          <div className="absolute top-[calc(100%+6px)] right-0 z-5 overflow-hidden rounded-sm bg-paper shadow-card">
            <button type="button" className={ITEM} onClick={ask} disabled={generating}>
              <Icon name="trash" />
              Delete lesson
            </button>
          </div>
        )}
      </div>
      {asking && <DeleteLessonAsk lesson={lesson} onKeep={keep} />}
    </>
  );
}
