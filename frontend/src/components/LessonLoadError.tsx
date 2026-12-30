import { Link } from "react-router";
import { ApiError } from "../api/http";
import { HTTP_STATUS } from "../constants/http";
import { PAGE_PATHS } from "../constants/pagePaths";
import { LoadError } from "./LoadError";

export function LessonLoadError({ error, onRetry }: { error: Error; onRetry: () => unknown }) {
  const missing = error instanceof ApiError && error.status === HTTP_STATUS.NOT_FOUND;
  if (!missing) return <LoadError message={`Could not load lesson: ${error.message}`} onRetry={onRetry} />;
  return (
    <div role="alert">
      <p className="my-4">This lesson does not exist.</p>
      <Link to={PAGE_PATHS.lessons}>Back to lessons</Link>
    </div>
  );
}
