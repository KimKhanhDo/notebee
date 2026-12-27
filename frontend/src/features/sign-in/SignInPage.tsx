// S7 Sign in (screens.md, "S7 - Sign in"): the app name and "Sign in with Google". Only accounts
// on the invite list get in; then the person lands on the page they opened, or the dashboard.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { api, ApiError } from "../../api/client";
import { isSignedOut, refresh, useMe } from "../../api/queries";
import honeybee from "../../assets/honeybee.png";
import openBook from "../../assets/open-book.png";
import pencil from "../../assets/pencil.png";
import { Icon } from "../../components/Icon";
import { afterSignIn } from "./next";
import "./sign-in.css";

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

  return (
    <div className="sign-in">
      <div className="sign-in__art" aria-hidden="true">
        <div className="sign-in__pictures">
          <img className="sign-in__book" src={openBook} alt="" />
          <img className="sign-in__bee" src={honeybee} alt="" />
          <img className="sign-in__pencil" src={pencil} alt="" />
        </div>
      </div>
      <main className="sign-in__main">
        <div className="sign-in__box">
          <h1 className="sign-in__name">
            <Icon name="notebook" />
            <span>
              Note<span className="brand-bee">bee</span>
            </span>
          </h1>
          <p className="sign-in__line">Your English notes, quizzes and reviews in one notebook.</p>
          <button
            type="button"
            className="sign-in__google"
            onClick={() => signIn.mutate()}
            disabled={busy}
            aria-busy={busy}
          >
            {/* Each label sits in its own span: a translation extension that wraps the words then
                changes only the span's insides, and React can still swap the span. */}
            {busy ? (
              <>
                <span className="sign-in__spinner" aria-hidden="true" />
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
            <div className="sign-in__note sign-in__note--refused" role="alert">
              <Icon name="lock" />
              <span>{signIn.error.message}</span>
            </div>
          ) : failure ? (
            <div className="sign-in__note" role="alert">
              <Icon name={failure instanceof ApiError ? "alert" : "offline"} />
              <div>
                {failure instanceof ApiError ? (
                  // The app answered with an error: say what it said.
                  <p>
                    <strong>Could not sign in.</strong> {failure.message}
                  </p>
                ) : (
                  // No answer at all: the connection or the app is down (S7-AC4).
                  <p>
                    <strong>Could not reach the app.</strong> Check your internet connection, then try again.
                  </p>
                )}
                <button type="button" className="sign-in__retry" onClick={tryAgain}>
                  Try again
                </button>
              </div>
            </div>
          ) : (
            <p className="sign-in__small">Invite only.</p>
          )}
        </div>
      </main>
    </div>
  );
}

// Google's "G", in its own colours, as Google asks for on a sign-in button.
function GoogleMark() {
  return (
    <svg className="sign-in__g" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
