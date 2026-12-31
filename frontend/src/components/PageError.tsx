import pencil from "../assets/pencil.png";
import { Button, ButtonLink } from "./Button";
import { PageCard } from "./PageCard";
import { PAGE_PATHS } from "../constants/pagePaths";

export function PageError({ alone = false }: { alone?: boolean }) {
  return (
    <PageCard
      alone={alone}
      picture={<CrackedPencil />}
      title="Something went wrong on this page"
      text="Try again, or go back to the dashboard."
    >
      <Button size="compact" onClick={() => window.location.reload()}>
        Try again
      </Button>
      <ButtonLink variant="quiet" size="compact" to={PAGE_PATHS.dashboard}>
        Go to dashboard
      </ButtonLink>
    </PageCard>
  );
}

// Two copies of one picture, cut along the same jagged line.
function CrackedPencil() {
  return (
    <div className="relative mx-auto mb-3 size-16" aria-hidden="true">
      <img
        className="absolute inset-0 size-full -translate-x-0.5 translate-y-0.5 [clip-path:polygon(-5%_0%,34%_39%,39%_50%,46%_47%,50%_60%,57%_58%,105%_105%,-5%_105%)]"
        src={pencil}
        alt=""
        width={64}
        height={64}
      />
      <img
        className="absolute inset-0 size-full translate-x-0.5 -translate-y-0.5 [clip-path:polygon(-5%_0%,34%_39%,39%_50%,46%_47%,50%_60%,57%_58%,105%_105%,105%_-5%,-5%_-5%)]"
        src={pencil}
        alt=""
        width={64}
        height={64}
      />
    </div>
  );
}
