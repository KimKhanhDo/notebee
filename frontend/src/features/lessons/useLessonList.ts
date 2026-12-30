import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { LessonFilters } from "../../api/client";
import { lessonListQuery } from "../../api/queries";
import { QUIZ_CHECK_MS } from "../../constants/time";
import { hasFilters } from "./filters";

export function useLessonList(filters: LessonFilters) {
  const query = useQuery({
    ...lessonListQuery(filters),
    // Keep the old rows (or the old "No lessons match") on screen until the new list arrives,
    // so changing a filter or the search never flashes "Loading..." or an empty sheet (S1-AC15).
    placeholderData: keepPreviousData,
    // While a lesson's quiz is being made, check again until its row can drop "No quiz yet".
    refetchInterval: (q) => (q.state.data?.some((l) => l.status === "GENERATING_QUIZ") ? QUIZ_CHECK_MS : false),
  });

  // An empty list kept from an older search had a search or filter: a library with no lessons
  // has only one key, so it is never a placeholder.
  const noMatch = hasFilters(filters) || query.isPlaceholderData;
  // The search and filters of the list on screen: while a new list loads, the old one (and its
  // "No lessons match" line) stays, so the line names the search it belongs to.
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
