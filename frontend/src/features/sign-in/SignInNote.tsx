import { ApiError } from "../../api/http";
import { Icon } from "../../components/Icon";

const NOTE =
  "flex items-start gap-2.5 rounded-sm px-3.5 py-3 text-left text-[0.9375rem] leading-[1.45] text-ink [&_svg]:mt-px [&_svg]:size-5 [&_svg]:flex-none";

interface Props {
  refusal?: Error; // signing in refused this account: not on the invite list
  failure: Error | null; // anything else that went wrong
  onTryAgain: () => void;
}

export function SignInNote({ refusal, failure, onTryAgain }: Props) {
  if (refusal)
    return (
      <div className={`${NOTE} bg-red-tint [&_svg]:text-red-pen`} role="alert">
        <Icon name="lock" />
        <span>{refusal.message}</span>
      </div>
    );
  if (failure)
    return (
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
            onClick={onTryAgain}
          >
            Try again
          </button>
        </div>
      </div>
    );
  return <p className="m-0 text-sm text-ink-soft">Invite only.</p>;
}
