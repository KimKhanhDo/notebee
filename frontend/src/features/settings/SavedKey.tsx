import { useEffect, useRef } from "react";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { KeyPlan } from "./KeyPlan";
import { useRemoveAiKey } from "./useAiKey";

interface Props {
  maskedKey: string;
  freeLessonsPerDay: number;
  onRemoved: () => void;
}

export function SavedKey({ maskedKey, freeLessonsPerDay, onRemoved }: Props) {
  const remove = useRemoveAiKey(onRemoved);
  const removeButton = useRef<HTMLButtonElement>(null);

  // In an effect, not in the mutation's callback: the button is still disabled there and cannot take the focus.
  useEffect(() => {
    if (remove.isError) removeButton.current?.focus();
  }, [remove.isError]);

  return (
    <>
      <KeyPlan>You add lessons with your own key, with no daily limit. You pay Anthropic for what you use.</KeyPlan>
      <div className="flex items-center gap-3.5 rounded-sm border border-rule py-3 pr-3 pl-3.5">
        <span className="grid size-10 flex-none place-items-center rounded-full bg-blue-tint text-blue-ink [&_svg]:size-5">
          <Icon name="key" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <b>Claude API key</b>
          <span className="flex flex-wrap items-center gap-x-2.5 text-sm">
            <span className="font-mono text-ink-soft">{maskedKey}</span>
            <span className="inline-flex items-center gap-1 font-extrabold text-green-tick [&_svg]:size-[15px]">
              <Icon name="check" />
              Works
            </span>
          </span>
        </span>
        <Button
          variant="quiet"
          size="small"
          className="pointer-coarse:min-h-11"
          onClick={() => remove.mutate()}
          disabled={remove.isPending}
          ref={removeButton}
        >
          Remove
        </Button>
      </div>
      {remove.isError && (
        <p role="alert" className="mt-2.5 text-sm font-bold text-red-pen">
          Could not remove your key: {remove.error.message}
        </p>
      )}
      <p className="mt-2 text-sm text-ink-soft">
        Saved encrypted, used only for your own lessons and quizzes. Remove it to go back to the {freeLessonsPerDay}{" "}
        free lessons a day.
      </p>
    </>
  );
}
