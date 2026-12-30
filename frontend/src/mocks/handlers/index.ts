import { createDb, type MockDb, moveDatesToToday, signedIn } from "../db";
import { accountHandlers } from "./account";
import type { HandlerOptions, MockContext } from "./context";
import { dashboardHandlers } from "./dashboard";
import { lessonHandlers } from "./lessons";
import { quizHandlers } from "./quiz";
import { reviewHandlers } from "./review";
import { topicHandlers } from "./topics";
import { vocabHandlers } from "./vocab";

export function createHandlers(db: MockDb = createDb(), base = "", options: HandlerOptions = {}) {
  // `!`: the guard in account.ts refuses anyone who is not invited.
  const me = () => signedIn(db)!;
  const context: MockContext = { db, base, options, me, owns: (lesson) => lesson.ownerId === me().id };
  // The first handler that answers wins: the account ones, with their guard, stay first.
  return [
    ...accountHandlers(context),
    ...lessonHandlers(context),
    ...vocabHandlers(context),
    ...quizHandlers(context),
    ...reviewHandlers(context),
    ...dashboardHandlers(context),
    ...topicHandlers(context),
  ];
}

const browserDb = createDb();
browserDb.signedInId = undefined;
moveDatesToToday(browserDb);
export const handlers = createHandlers(browserDb, "", { notesDelayMs: 2000 });
