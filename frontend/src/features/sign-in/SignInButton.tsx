import { Spinner } from "../../components/Spinner";
import { GoogleMark } from "./GoogleMark";

export function SignInButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    // The same size while busy. "!" on the focus look: the ring of ":focus-visible" in base.css,
    // outside Tailwind's layers, would win over it.
    <button
      type="button"
      className="mx-0 mt-6.5 mb-3.5 flex h-13 w-full cursor-pointer items-center justify-center gap-3 rounded-sm border-0 bg-google [font-family:inherit] text-[length:inherit] leading-[inherit] font-extrabold text-ink shadow-[inset_0_0_0_1.5px_var(--rule),var(--shadow)] transition-[box-shadow,background-color] duration-250 hover:not-disabled:shadow-[inset_0_0_0_1.5px_var(--blue-light),0_2px_4px_rgb(31_42_68/0.06),0_10px_22px_-12px_rgb(31_42_68/0.28)] focus-visible:shadow-[inset_0_0_0_1.5px_var(--blue),var(--focus)]! disabled:cursor-progress disabled:bg-paper disabled:text-ink-soft md:mt-7.5"
      onClick={onClick}
      disabled={busy}
      aria-busy={busy}
    >
      {/* Each label sits in its own span: a translation extension that wraps the words then
          changes only the span's insides, and React can still swap the span. */}
      {busy ? (
        <>
          <Spinner slow />
          <span>Signing in...</span>
        </>
      ) : (
        <>
          <GoogleMark />
          <span>Sign in with Google</span>
        </>
      )}
    </button>
  );
}
