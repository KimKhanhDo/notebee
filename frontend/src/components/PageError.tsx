// When a page breaks while it renders: a paper card in the app instead of the router's developer
// page, in the middle of the page. Inside the layout the sidebar stays; at the top level the card
// sits in the middle of the whole screen.
import pencil from "../assets/pencil.png";
import { Button, ButtonLink } from "./Button";
import { PAGE_PATHS } from "../constants/pagePaths";

export function PageError({ alone = false }: { alone?: boolean }) {
  // At the top level there is no layout around it: the whole screen, with the page's side margins.
  // Inside, the height leaves out main's padding.
  const place = alone
    ? "min-h-dvh px-4 py-6"
    : "min-h-[calc(100dvh-120px-env(safe-area-inset-bottom))] md:min-h-[calc(100dvh-80px)]";
  return (
    <div className={`grid place-items-center ${place}`}>
      {/* A soft red edge: the red of error messages, mostly paper. */}
      <section
        className="w-[min(23.75rem,100%)] rounded-(--radius) bg-paper px-7 pt-[26px] pb-6 text-center shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--red-pen)_30%,var(--paper)),var(--shadow)]"
        role="alert"
        aria-labelledby="page-error-title"
      >
        {/* A cracked pencil: two copies of the pencil, each cut along the same jagged line and moved a
            little apart. */}
        <div className="relative mx-auto mt-0 mb-3 size-16" aria-hidden="true">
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
        <h1 id="page-error-title" className="mt-0 mb-1.5 text-lg font-extrabold text-balance text-blue-ink">
          Something went wrong on this page
        </h1>
        <p className="mx-auto mt-0 mb-5 max-w-[32ch] text-ink-soft">Try again, or go back to the dashboard.</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button size="compact" onClick={() => window.location.reload()}>
            Try again
          </Button>
          <ButtonLink variant="quiet" size="compact" to={PAGE_PATHS.dashboard}>
            Go to dashboard
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
