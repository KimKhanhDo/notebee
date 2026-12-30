import { Navigate, useSearchParams } from "react-router";
import { Icon } from "../../components/Icon";
import { afterSignIn } from "./next";
import { SignInArt } from "./SignInArt";
import { SignInButton } from "./SignInButton";
import { SignInNote } from "./SignInNote";
import { useSignIn } from "./useSignIn";

export function SignInPage() {
  const [params] = useSearchParams();
  const next = afterSignIn(params.get("next"));
  const { signedIn, busy, refusal, failure, signIn, tryAgain } = useSignIn(next);

  if (signedIn) return <Navigate to={next} replace />; // already signed in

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
          <SignInButton busy={busy} onClick={signIn} />
          <SignInNote refusal={refusal} failure={failure} onTryAgain={tryAgain} />
        </div>
      </main>
    </div>
  );
}
