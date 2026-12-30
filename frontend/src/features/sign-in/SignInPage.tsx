// S7 Sign in (screens.md, "S7 - Sign in"): the app name and "Sign in with Google". Only accounts
// on the invite list get in; then the person lands on the page they opened, or the dashboard.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { api } from "../../api/client";
import { ApiError } from "../../api/http";
import { isSignedOut, refresh, useMe } from "../../api/queries";
import { Icon } from "../../components/Icon";
import { GoogleMark } from "./GoogleMark";
import { afterSignIn } from "./next";
import { SignInArt } from "./SignInArt";

// A message under the button.
const NOTE =
  "flex items-start gap-2.5 rounded-sm px-3.5 py-3 text-left text-[0.9375rem] leading-[1.45] text-ink [&_svg]:mt-px [&_svg]:size-5 [&_svg]:flex-none";

export function SignInPage() {
  const [params] = useSearchParams();
  const next = afterSignIn(params.get("next"));
  // A failure the other screens already waited for is shown at once, not fetched again.
  const me = useMe({ retryOnMount: false });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signIn = useMutation({
    mutationFn: () => api.signIn(),
    onSuccess: (person) => {
      refresh.signedIn(qc, person);
      void navigate(next, { replace: true });
    },
  });

  if (me.isSuccess) return <Navigate to={next} replace />; // already signed in

  // Busy while the app checks whether someone is signed in, and while signing in.
  const busy = signIn.isPending || me.isFetching;
  // Signing in refused this account: not on the invite list.
  const notInvited = signIn.isError && isSignedOut(signIn.error);
  // Something else went wrong, while checking who is signed in or while signing in. A refusal of
  // the check is the normal signed-out case, not a failure.
  const failure = busy
    ? null
    : signIn.isError
      ? notInvited
        ? null
        : signIn.error
      : me.isError && !isSignedOut(me.error)
        ? me.error
        : null;
  const tryAgain = () => (signIn.isError ? signIn.mutate() : void me.refetch());

  // A split screen, no sidebar; on a phone, the pictures on top and the sign-in part below.
  return (
    <div className="grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr] bg-ground md:grid-cols-2 md:grid-rows-none">
      <SignInArt />
      <main className="mx-auto grid w-full max-w-[44rem] items-start justify-items-center px-6 pt-8.5 pb-7 md:place-items-center md:p-10">
        <div className="w-full max-w-95 text-center">
          <h1 className="mt-0 mb-2.5 flex items-center justify-center gap-3 text-[2rem] font-black tracking-[-0.02em] text-blue-ink md:text-[2.5rem] [&_svg]:size-[30px] [&_svg]:text-blue md:[&_svg]:size-[38px]">
            <Icon name="notebook" />
            <span>
              Note<span className="brand-bee">bee</span>
            </span>
          </h1>
          <p className="mx-auto my-0 max-w-[30ch] text-[1.0625rem] text-ink-soft">
            Your English notes, quizzes and reviews in one notebook.
          </p>
          {/* The same size while busy. "!" on the focus look: the ring of ":focus-visible" in theme.css,
              outside Tailwind's layers, would win over it. */}
          <button
            type="button"
            className="mx-0 mt-6.5 mb-3.5 flex h-13 w-full cursor-pointer items-center justify-center gap-3 rounded-sm border-0 bg-google [font-family:inherit] text-[length:inherit] leading-[inherit] font-extrabold text-ink shadow-[inset_0_0_0_1.5px_var(--rule),var(--shadow)] transition-[box-shadow,background-color] duration-250 hover:not-disabled:shadow-[inset_0_0_0_1.5px_var(--blue-light),0_2px_4px_rgb(31_42_68/0.06),0_10px_22px_-12px_rgb(31_42_68/0.28)] focus-visible:shadow-[inset_0_0_0_1.5px_var(--blue),var(--focus)]! disabled:cursor-progress disabled:bg-paper disabled:text-ink-soft md:mt-7.5"
            onClick={() => signIn.mutate()}
            disabled={busy}
            aria-busy={busy}
          >
            {/* Each label sits in its own span: a translation extension that wraps the words then
                changes only the span's insides, and React can still swap the span. */}
            {busy ? (
              <>
                <span
                  className="size-4.5 flex-none animate-sign-in-spin rounded-full border-[2.5px] border-blue-light border-t-blue"
                  aria-hidden="true"
                />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <GoogleMark />
                <span>Sign in with Google</span>
              </>
            )}
          </button>
          {notInvited ? (
            // A soft red note.
            <div className={`${NOTE} bg-red-tint [&_svg]:text-red-pen`} role="alert">
              <Icon name="lock" />
              <span>{signIn.error.message}</span>
            </div>
          ) : failure ? (
            // A paper note.
            <div className={`${NOTE} bg-paper shadow-[inset_0_0_0_1.5px_var(--rule)] [&_svg]:text-blue`} role="alert">
              <Icon name={failure instanceof ApiError ? "alert" : "offline"} />
              <div>
                {failure instanceof ApiError ? (
                  // The app answered with an error: say what it said.
                  <p className="m-0">
                    <strong>Could not sign in.</strong> {failure.message}
                  </p>
                ) : (
                  // No answer at all: the connection or the app is down (S7-AC4).
                  <p className="m-0">
                    <strong>Could not reach the app.</strong> Check your internet connection, then try again.
                  </p>
                )}
                <button
                  type="button"
                  className="mt-2.5 inline-flex h-8.5 cursor-pointer items-center rounded-pill border-0 bg-blue-tint px-3.5 py-0 [font-family:inherit] text-sm leading-[inherit] font-extrabold text-blue-ink hover:bg-blue-light"
                  onClick={tryAgain}
                >
                  Try again
                </button>
              </div>
            </div>
          ) : (
            <p className="m-0 text-sm text-ink-soft">Invite only.</p>
          )}
        </div>
      </main>
    </div>
  );
}
