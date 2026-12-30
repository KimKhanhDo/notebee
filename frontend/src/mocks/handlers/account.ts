import { delay, http, HttpResponse } from "msw";
import { API_PATHS } from "../../constants/apiPaths";
import { HTTP_STATUS } from "../../constants/http";
import type { SignedInPerson } from "../../types";
import { KIM, signedIn } from "../db";
import { error, INVITE_ONLY } from "./answers";
import type { MockContext } from "./context";

export function accountHandlers({ db, base, options, me }: MockContext) {
  return [
    http.post(`${base}${API_PATHS.signIn}`, async () => {
      await delay();
      const person = db.people.find((p) => p.id === (options.googleAccount ?? KIM));
      if (!person?.invited) return error(HTTP_STATUS.FORBIDDEN, INVITE_ONLY);
      db.signedInId = person.id;
      const { id, name, canAddLessons } = person;
      return HttpResponse.json<SignedInPerson>({ id, name, canAddLessons });
    }),

    http.post(`${base}${API_PATHS.signOut}`, async () => {
      await delay();
      db.signedInId = undefined;
      return new HttpResponse(null, { status: HTTP_STATUS.NO_CONTENT });
    }),

    // Answering nothing passes the request on to the handlers below.
    http.all(`${base}${API_PATHS.all}`, () => {
      if (db.signedInId === undefined) return error(HTTP_STATUS.UNAUTHORIZED, "Sign in first.");
      if (!signedIn(db)) return error(HTTP_STATUS.FORBIDDEN, INVITE_ONLY);
    }),

    http.get(`${base}${API_PATHS.me}`, async () => {
      await delay();
      const { id, name, canAddLessons } = me();
      return HttpResponse.json<SignedInPerson>({ id, name, canAddLessons });
    }),
  ];
}
