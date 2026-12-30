// HTTP status codes, by their standard names. A comment says what one means in Notebee.
export const HTTP_STATUS = {
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401, // nobody is signed in
  FORBIDDEN: 403, // not on the invite list; also a change only the lesson owner may make
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422, // the lesson page could not be read, so no lesson was made
  CLIENT_CLOSED_REQUEST: 499, // the request was cancelled
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;
