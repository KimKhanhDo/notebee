import { ButtonLink } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { PAGE_PATHS } from "../../constants/pagePaths";

interface Props {
  title: string;
  text: string;
  onCheckKey?: () => void; // given when the own AI key is what failed
}

export function FailureNote({ title, text, onCheckKey }: Props) {
  return (
    <div
      className="mb-4.5 flex flex-wrap items-center gap-3.5 rounded-sm bg-red-tint px-4.5 py-3.5 text-[0.92rem] text-ink [&>svg]:size-[22px] [&>svg]:flex-none [&>svg]:self-start [&>svg]:text-red-pen"
      role="alert"
    >
      <Icon name="warning" />
      <p className="min-w-0 flex-1 leading-5.5">
        <strong className="block font-extrabold text-red-pen">{title}</strong> {text}
      </p>
      {onCheckKey && (
        <ButtonLink
          to={PAGE_PATHS.settings}
          variant="onRed"
          size="small"
          className="max-md:min-h-11 max-md:w-full"
          onClick={onCheckKey}
        >
          Check my key
        </ButtonLink>
      )}
    </div>
  );
}
