import { PAGE_PATHS } from "../constants/pagePaths";
import { ButtonLink } from "./Button";
import { Icon } from "./Icon";
import { PageCard } from "./PageCard";

export function LinkOffCard() {
  return (
    <PageCard
      picture={
        <span className="mx-auto mb-2 grid size-16 place-items-center rounded-full bg-blue-tint text-blue-ink [&_svg]:size-7.5">
          <Icon name="unlink" />
        </span>
      }
      title="This link no longer works"
      text="The person who shared this lesson turned the link off or deleted the lesson. Ask them if you still need it."
    >
      <ButtonLink size="compact" to={PAGE_PATHS.dashboard}>
        Go to dashboard
      </ButtonLink>
    </PageCard>
  );
}
