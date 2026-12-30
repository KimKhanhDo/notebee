import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../../api/client";
import { isSignedOut, refresh, useMe } from "../../api/queries";

export function useSignIn(next: string) {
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

  // Busy while the app checks whether someone is signed in, and while signing in.
  const busy = signIn.isPending || me.isFetching;
  // Signing in refused this account: not on the invite list.
  const refusal = signIn.error && isSignedOut(signIn.error) ? signIn.error : undefined;
  // Something else went wrong, while checking who is signed in or while signing in. A refusal of
  // the check is the normal signed-out case, not a failure.
  const error = signIn.error ?? me.error;
  const failure = busy || isSignedOut(error) ? null : error;
  const tryAgain = () => (signIn.isError ? signIn.mutate() : void me.refetch());

  return { signedIn: me.isSuccess, busy, refusal, failure, signIn: () => signIn.mutate(), tryAgain };
}
