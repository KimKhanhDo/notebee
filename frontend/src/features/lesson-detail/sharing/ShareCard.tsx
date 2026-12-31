import { useState } from "react";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { OverlayCard } from "../../../components/OverlayCard";
import { PAGE_PATHS } from "../../../constants/pagePaths";
import type { Lesson } from "../../../types";
import { CopyLink } from "./CopyLink";
import { Reveal } from "./Reveal";
import { ShareSwitch } from "./ShareSwitch";
import type { Sharing } from "./useSharing";

const FACT = "flex items-start gap-2.5 [&_svg]:mt-0.75 [&_svg]:size-4.5 [&_svg]:flex-none [&_svg]:text-blue";

interface Props {
  lesson: Lesson;
  sharing: Sharing;
  onClose: () => void;
}

export function ShareCard({ lesson, sharing, onClose }: Props) {
  const shared = lesson.shareToken !== undefined;
  // Kept after sharing is turned off, so the field is not emptied while its part fades.
  const [token, setToken] = useState(lesson.shareToken);
  if (lesson.shareToken && lesson.shareToken !== token) setToken(lesson.shareToken);

  return (
    <OverlayCard place="wide" role="dialog" title="Share this lesson" onClose={onClose}>
      <ShareSwitch on={sharing.on} onToggle={sharing.toggle} />
      {sharing.error && (
        <p className="mt-3 text-sm font-bold text-red-pen" role="alert">
          {sharing.error}
        </p>
      )}

      <Reveal open={!shared}>
        <p className="pt-4 text-ink-soft">
          Only you can see this lesson. Turn on sharing to get a link to send to a friend.
        </p>
      </Reveal>
      <Reveal open={shared}>
        {token && (
          <CopyLink
            key={token}
            link={window.location.origin + PAGE_PATHS.sharedLesson(token)}
            disabled={sharing.saving}
          />
        )}
        <ul className="mt-4 grid gap-2">
          <li className={FACT}>
            <Icon name="check" />
            <span>Your friend signs in with Google, studies this lesson and does its quizzes.</span>
          </li>
          <li className={FACT}>
            <Icon name="check" />
            <span>Only you can change it. Their answers and scores stay private, and so do yours.</span>
          </li>
        </ul>
        <p className="mt-3.5 border-t border-rule pt-3 text-sm text-ink-soft">
          Turn sharing off and this link stops working at once. Turning it on again makes a new link.
        </p>
      </Reveal>

      <div className="mt-4.5 flex justify-end">
        <Button variant="quiet" className="max-md:flex-1" onClick={onClose}>
          Done
        </Button>
      </div>
    </OverlayCard>
  );
}
