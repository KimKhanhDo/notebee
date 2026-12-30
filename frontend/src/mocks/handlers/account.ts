import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import type { SignedInPerson, SignInRequest } from "../../types";
import { GOOGLE_ACCOUNTS, KIM, signedIn } from "../db";
import { badRequest, error } from "./answers";
import type { MockContext } from "./context";

export function accountHandlers({ db, base, options, me }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.signIn}`, async ({ request }) => {
      await delay();
      const { code } = (await request.json()) as SignInRequest;
      if (!code) return badRequest("code is required");
      const account = GOOGLE_ACCOUNTS.find((a) => a.id === (options.googleAccount ?? KIM));
      if (!account) return error("GOOGLE_SIGN_IN_FAILED", "Google did not accept the sign-in.");
      if (!db.people.some((p) => p.id === account.id)) db.people.push({ ...account });
      db.signedInId = account.id;
      return HttpResponse.json<SignedInPerson>(account);
    }),

    http.post(`${base}${API_PATHS.signOut}`, async () => {
      await delay();
      db.signedInId = undefined;
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),

    // Answering nothing passes the request on to the handlers below.
    http.all(`${base}${API_PATHS.all}`, () => {
      if (!signedIn(db)) return error("NOT_SIGNED_IN", "Sign in first.");
    }),

    http.get(`${base}${API_PATHS.me}`, async () => {
      await delay();
      return HttpResponse.json<SignedInPerson>(me());
    }),
  ];
}
