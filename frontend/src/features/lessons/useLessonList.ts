import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { LessonFilters } from "../../api/client";
import { lessonListQuery } from "../../api/queries";
import { QUIZ_CHECK_MS } from "../../constants/time";
import type { LessonList } from "../../types";
import { PAGE_SIZE, pageOf } from "./pages";

interface Asked {
  filters: LessonFilters;
  page: number;
}

export interface ShownList extends Asked {
  list: LessonList;
}

const pageQuery = ({ filters, page }: Asked) => lessonListQuery(filters, { page, pageSize: PAGE_SIZE });

const isPastLast = (list: LessonList) => list.total > 0 && list.lessons.length === 0;

// The last list stays on screen while another loads (S1-AC15). Not keepPreviousData: it would also keep
// the empty answer for a page past the last one.
function useListOnScreen(asked: Asked, hasArrived: boolean): ShownList | undefined {
  const [onScreen, setOnScreen] = useState(asked);
  if (hasArrived && (onScreen.filters !== asked.filters || onScreen.page !== asked.page)) setOnScreen(asked);
  // Only read from the cache: useLessonList does the loading.
  const { data: list } = useQuery({ ...pageQuery(onScreen), enabled: false });
  return list && !isPastLast(list) ? { ...onScreen, list } : undefined;
}

export function useLessonList(filters: LessonFilters, page: number) {
  const query = useQuery({
    ...pageQuery({ filters, page }),
    refetchInterval: (q) => (q.state.data?.lessons.some((l) => l.status === "GENERATING_QUIZ") ? QUIZ_CHECK_MS : false),
  });
  const { data } = query;
  // Loaded in advance, so that "Next" shows at once.
  useQuery({ ...pageQuery({ filters, page: page + 1 }), enabled: !!data && page * PAGE_SIZE < data.total });

  const pastLast = data && isPastLast(data) ? data : undefined;
  const arrived = !!data && !pastLast;
  const lastList = useListOnScreen({ filters, page }, arrived);
  // A page that could not be loaded shows only its message: no rows of another over "Try again".
  const shown = query.error && !arrived ? undefined : lastList;

  // Only a fresh answer moves the address: a remembered one may have lessons again by now.
  const isFresh = query.fetchStatus === "idle" && !query.error;

  return {
    shown,
    error: query.error,
    isOldList: !!shown && shown.list !== data,
    lastPage: pastLast && isFresh ? pageOf(pastLast.total, page).page : undefined,
    retry: () => query.refetch(),
  };
}
