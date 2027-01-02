import { useRef, useState } from "react";
import { Button, ButtonLink } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { Spinner } from "../../../components/Spinner";
import { PAGE_PATHS } from "../../../constants/pagePaths";
import type { Lesson } from "../../../types";
import { ShareCard } from "../sharing/ShareCard";
import { useSharing } from "../sharing/useSharing";
import { MoreMenu } from "./MoreMenu";
import type { Generate } from "./QuizNotice";

// "!" where Button's own size says otherwise.
const CARD_BUTTON = "h-9 min-h-9! gap-1.5! px-3.5! py-0! text-[0.88rem] [&_svg]:size-[15px]!";
const OWNER_BUTTON = `${CARD_BUTTON} max-sm:flex-1`;
// On a phone it has its own row, above the owner's buttons.
const QUIZ_BUTTON = `${CARD_BUTTON} max-sm:order-first max-sm:w-full`;

interface Props {
  lesson: Lesson;
  generate: Generate;
  generating: boolean; // the first quiz or new questions
  triesUsedUp: boolean; // "Create quiz" would be refused
  onEdit: () => void;
}

export function LessonButtons({ lesson, generate, generating, triesUsedUp, onEdit }: Props) {
  const owner = lesson.canEdit;
  // Held here, not in the card, so that a request and its failure outlive a closed card.
  const [shareOpen, setShareOpen] = useState(false);
  const sharing = useSharing(lesson, () => setShareOpen(true)); // a failure opens the card again
  const shareButton = useRef<HTMLButtonElement>(null);

  function closeSharing() {
    setShareOpen(false);
    sharing.forgetError();
    shareButton.current?.focus();
  }

  return (
    <>
      <div className="flex flex-none gap-2.5 max-sm:w-full max-sm:flex-wrap">
        {owner && (
          <>
            <Button variant="quiet" className={OWNER_BUTTON} onClick={onEdit} disabled={generating}>
              <Icon name="edit" />
              Edit
            </Button>
            <Button variant="quiet" className={OWNER_BUTTON} onClick={() => setShareOpen(true)} ref={shareButton}>
              <Icon name="link" />
              Share
            </Button>
            <MoreMenu lesson={lesson} generating={generating} />
          </>
        )}
        {lesson.status === "READY" ? (
          <ButtonLink className={QUIZ_BUTTON} to={PAGE_PATHS.quiz(lesson.id)}>
            Start quiz
          </ButtonLink>
        ) : (
          owner &&
          !triesUsedUp && (
            <Button className={QUIZ_BUTTON} onClick={() => generate.mutate()} disabled={generating}>
              {generating && <Spinner onBlue />}
              {generating ? "Creating quiz..." : "Create quiz"}
            </Button>
          )
        )}
      </div>
      {shareOpen && <ShareCard lesson={lesson} sharing={sharing} onClose={closeSharing} />}
    </>
  );
}
