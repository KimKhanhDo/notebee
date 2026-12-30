import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { LessonFilters } from "../../api/client";
import { lessonListQuery } from "../../api/queries";
import { QUIZ_CHECK_MS } from "../../constants/time";
import { hasFilters } from "./filters";

export function useLessonList(filters: LessonFilters) {
  const query = useQuery({
    ...lessonListQuery(filters),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.some((l) => l.status === "GENERATING_QUIZ") ? QUIZ_CHECK_MS : false),
  });

  // A placeholder list is never that of a library with no lessons, which has only one query key.
  const noMatch = hasFilters(filters) || query.isPlaceholderData;
  // The old list stays while a new one loads, so "No lessons match" keeps naming its own search.
  const [shownFor, setShownFor] = useState(filters);
  if (query.isSuccess && !query.isPlaceholderData && shownFor !== filters) setShownFor(filters);

  return {
    lessons: query.data,
    error: query.error,
    isOldList: query.isPlaceholderData,
    retry: () => query.refetch(),
    shownFor,
    noMatch,
  };
}
