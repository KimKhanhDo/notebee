import { HTTP_STATUS } from "../../constants/http";
import { MAX_TOPICS } from "../../constants/limits";
import type { CreateLessonRequest } from "../../types";
import { badRequest, error, titleRequired, tooManyTopics } from "./answers";

async function readBody(request: Request): Promise<CreateLessonRequest | Response> {
  if (!request.headers.get("content-type")?.includes("multipart/form-data"))
    return (await request.json()) as CreateLessonRequest;
  const form = await request.formData();
  const data = form.get("data");
  if (typeof data !== "string") return badRequest("Lesson data is missing");
  const body = JSON.parse(data) as CreateLessonRequest;
  if (!form.get("file")) return badRequest("PDF file is missing");
  return body;
}

function refusal(body: CreateLessonRequest, linkFails: boolean): Response | undefined {
  if (body.transcriptSource === "LINK") {
    if (!body.link?.trim()) return badRequest("Link is required");
    if (linkFails || body.link.includes("unreadable"))
      return error(HTTP_STATUS.UNPROCESSABLE_ENTITY, "Could not read this page");
  } else if (!body.title?.trim()) return titleRequired();
  if (body.topicNames.length > MAX_TOPICS) return tooManyTopics();
  return undefined;
}

export async function readLessonRequest(request: Request, linkFails: boolean): Promise<CreateLessonRequest | Response> {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  return refusal(body, linkFails) ?? body;
}
