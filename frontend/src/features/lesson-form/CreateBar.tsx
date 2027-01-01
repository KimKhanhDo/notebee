import { useId, type Ref } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { PAGE_PATHS } from "../../constants/pagePaths";
import type { AiUsage } from "../../types";
import { freeLessonsStopped } from "./create";
import type { TooLong } from "./tooLong";

const WHAT_TO_DO: Record<TooLong, string> = {
  TEXT: "Shorten the text first.",
  WORDS: "Shorten the list first.",
  PAGE: "Use a shorter page first.",
  PDF: "Choose a shorter PDF first.",
  PDF_FILE: "Choose a smaller PDF first.",
};

interface LinesProps {
  missing?: string;
  tooLong?: TooLong;
  usage?: AiUsage;
  onToSettings: () => void;
}

interface Props extends LinesProps {
  disabled: boolean;
  ref: Ref<HTMLButtonElement>;
}

export function CreateBar({ disabled, ref, ...lines }: Props) {
  const linesId = useId();
  return (
    <div className="mt-5.5 flex flex-wrap items-center gap-x-4 gap-y-2.5 pt-5 [border-top:1px_solid_var(--rule)] max-sm:flex-col max-sm:items-stretch max-sm:text-center">
      <Button type="submit" disabled={disabled} aria-describedby={linesId} ref={ref}>
        Create lesson
      </Button>
      <div id={linesId} className="flex flex-col gap-1 text-[0.88rem] font-semibold text-ink-soft" aria-live="polite">
        <Lines {...lines} />
      </div>
    </div>
  );
}

function Lines({ missing, tooLong, usage, onToSettings }: LinesProps) {
  const stopped = freeLessonsStopped(usage);
  if (stopped === "BUDGET") return <p>No free lessons until next month</p>;
  if (usage && stopped === "TODAY")
    return (
      <p>
        <b className="text-ink">0 of {usage.freeLessonsPerDay}</b> free lessons left today
      </p>
    );
  if (tooLong) return <p>{WHAT_TO_DO[tooLong]}</p>;
  if (!usage) return <p>{missing ?? "Takes about a minute."}</p>;
  return (
    <>
      {missing && <p>{missing}</p>}
      <FreeLine usage={usage} onToSettings={onToSettings} />
    </>
  );
}

function FreeLine({ usage, onToSettings }: { usage: AiUsage; onToSettings: () => void }) {
  return (
    // The icon is part of the text, so it stays beside the words when the lines are centred.
    <p className="[&_svg]:mr-2 [&_svg]:inline [&_svg]:size-4.5 [&_svg]:align-[-4px] [&_svg]:text-blue">
      <Icon name={usage.aiKey ? "key" : "info"} />
      {usage.aiKey ? (
        "Uses your own AI key"
      ) : (
        <>
          <b className="text-ink">
            {usage.freeLessonsLeft} of {usage.freeLessonsPerDay}
          </b>{" "}
          free lessons left today.{" "}
          {/* Padding on an inline link moves no text. Less above than below, to stay clear of the button. */}
          <Link
            className="font-bold whitespace-nowrap text-blue-ink pointer-coarse:-mx-2 pointer-coarse:px-2 pointer-coarse:pt-2.5 pointer-coarse:pb-3.75"
            to={PAGE_PATHS.settings}
            onClick={onToSettings}
          >
            Use my own key
          </Link>
        </>
      )}
    </p>
  );
}
