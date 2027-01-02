import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { LessonFilters } from "../../api/client";
import { lessonListQuery } from "../../api/queries";
import { QUIZ_CHECK_MS } from "../../constants/time";
import type { LessonList } from "../../types";
import { PAGE_SIZE, pageOf } from "./pages";

export interface ShownList {
  list: LessonList;
  filters: LessonFilters;
  page: number;
}

export function useLessonList(filters: LessonFilters, page: number) {
  const query = useQuery({
    ...lessonListQuery(filters, { page, pageSize: PAGE_SIZE }),
    refetchInterval: (q) => (q.state.data?.lessons.some((l) => l.status === "GENERATING_QUIZ") ? QUIZ_CHECK_MS : false),
  });
  const { data } = query;
  // Loaded in advance, so that "Next" shows at once.
  useQuery({
    ...lessonListQuery(filters, { page: page + 1, pageSize: PAGE_SIZE }),
    enabled: !!data && page * PAGE_SIZE < data.total,
  });

  const isPastLast = !!data && data.total > 0 && data.lessons.length === 0;

  // The last list stays on screen while another loads (S1-AC15). Not keepPreviousData: it would also
  // keep the empty answer for a page past the last one.
  const [last, setLast] = useState<ShownList>();
  if (data && !isPastLast && data !== last?.list) setLast({ list: data, filters, page });
  const shown = query.error && !data ? undefined : last;

  return {
    shown,
    error: query.error,
    isOldList: !!shown && shown.list !== data,
    lastPage: isPastLast ? pageOf(data.total, page).page : undefined,
    retry: () => query.refetch(),
  };
}
