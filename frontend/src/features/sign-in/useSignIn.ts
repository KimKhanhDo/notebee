import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../../api/client";
import { GOOGLE_CODE } from "../../api/googleCode";
import { isSignedOut, refresh, useMe } from "../../api/queries";

export function useSignIn(next: string) {
  const me = useMe({ retryOnMount: false });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signIn = useMutation({
    mutationFn: () => api.signIn(GOOGLE_CODE),
    onSuccess: (person) => {
      refresh.signedIn(qc, person);
      void navigate(next, { replace: true });
    },
  });

  const busy = signIn.isPending || me.isFetching;
  // From checking who is signed in or from signing in. Being signed out is the normal case, no failure.
  const error = signIn.error ?? me.error;
  const failure = busy || isSignedOut(error) ? null : error;
  const tryAgain = () => (signIn.isError ? signIn.mutate() : void me.refetch());

  return { signedIn: me.isSuccess, busy, failure, signIn: () => signIn.mutate(), tryAgain };
}
