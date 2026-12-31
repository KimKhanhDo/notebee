import { Navigate, useSearchParams } from "react-router";
import { Icon } from "../../components/Icon";
import { afterSignIn, isShareLink } from "./next";
import { SignInArt } from "./SignInArt";
import { SignInButton } from "./SignInButton";
import { SignInNote } from "./SignInNote";
import { useSignIn } from "./useSignIn";

export function SignInPage() {
  const [params] = useSearchParams();
  const next = afterSignIn(params.get("next"));
  const { signedIn, busy, failure, signIn, tryAgain } = useSignIn(next);

  if (signedIn) return <Navigate to={next} replace />;

  return (
    <div className="grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr] bg-ground max-md:bg-blue-tint max-md:ruled-sign-in md:grid-cols-2 md:grid-rows-none">
      <SignInArt />
      <main className="mx-auto grid w-full max-w-[44rem] items-start justify-items-center pt-1 pr-5 pb-7 pl-13.25 md:place-items-center md:p-10">
        <div className="w-full max-w-95 text-center">
          <h1 className="mb-2.5 flex items-center justify-center gap-3 text-[2rem] font-black tracking-[-0.02em] text-blue-ink md:text-[2.5rem] [&_svg]:size-[30px] [&_svg]:text-blue md:[&_svg]:size-[38px]">
            <Icon name="notebook" />
            <span>
              Note<span className="brand-bee">bee</span>
            </span>
          </h1>
          <p className="mx-auto max-w-[30ch] text-[1.0625rem] text-blue-ink md:text-ink-soft">
            Your English notes, quizzes and reviews in one notebook.
          </p>
          {isShareLink(next) && (
            <p className="mt-4.5 -mb-1 rounded-sm bg-paper px-3.5 py-2.5 font-bold text-balance text-blue-ink shadow-[inset_0_0_0_1.5px_var(--blue-light),var(--shadow)] [&_svg]:mr-1.5 [&_svg]:inline-block [&_svg]:size-5 [&_svg]:align-[-4px]">
              <Icon name="link" />
              Sign in to see the lesson your friend shared with you.
            </p>
          )}
          <SignInButton busy={busy} onClick={signIn} />
          <SignInNote failure={failure} onTryAgain={tryAgain} />
        </div>
      </main>
    </div>
  );
}
