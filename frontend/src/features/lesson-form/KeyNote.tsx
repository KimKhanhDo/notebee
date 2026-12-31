import type { ReactNode } from "react";
import { ButtonLink } from "../../components/Button";
import { Icon, type IconName } from "../../components/Icon";
import { PAGE_PATHS } from "../../constants/pagePaths";

interface Props {
  title: string;
  children: ReactNode;
  icon?: IconName;
  addKey?: boolean; // whether a key of the learner's own would help
  className: string; // the space around the note
}

export function KeyNote({ title, children, icon = "key", addKey = true, className }: Props) {
  return (
    <div
      className={`flex items-center gap-4 rounded-sm bg-blue-tint px-4.5 py-4 max-md:flex-wrap ${className}`}
      role="status"
    >
      <span className="grid size-11 flex-none place-items-center rounded-full bg-paper text-blue-ink [&_svg]:size-5.5">
        <Icon name={icon} />
      </span>
      <div className="flex-1">
        <h2 className="mb-0.5 text-md font-black">{title}</h2>
        <p className="text-blue-ink">{children}</p>
      </div>
      {addKey && (
        <ButtonLink to={PAGE_PATHS.settings} className="flex-none max-md:w-full">
          Add my key
        </ButtonLink>
      )}
    </div>
  );
}
