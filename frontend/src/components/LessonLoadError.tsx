import { Link } from "react-router";
import { ApiError } from "../api/http";
import { isNoLongerShared } from "../api/queries";
import { PAGE_PATHS } from "../constants/pagePaths";
import { LinkOffCard } from "./LinkOffCard";
import { LoadError } from "./LoadError";

export function LessonLoadError({ error, onRetry }: { error: Error; onRetry: () => unknown }) {
  if (isNoLongerShared(error)) return <LinkOffCard />;
  const missing = error instanceof ApiError && error.code === "NOT_FOUND";
  if (!missing) return <LoadError message={`Could not load lesson: ${error.message}`} onRetry={onRetry} />;
  return (
    <div role="alert">
      <p className="my-4">This lesson does not exist.</p>
      <Link to={PAGE_PATHS.lessons}>Back to lessons</Link>
    </div>
  );
}
