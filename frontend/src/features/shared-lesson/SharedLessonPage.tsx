import { useQuery } from "@tanstack/react-query";
import { Navigate, useParams } from "react-router";
import { openedLinkQuery } from "../../api/queries";
import { LessonLoadError } from "../../components/LessonLoadError";
import { Loading } from "../../components/Loading";
import { PAGE_PATHS } from "../../constants/pagePaths";

export function SharedLessonPage() {
  const { token = "" } = useParams();
  const opened = useQuery(openedLinkQuery(token));

  // "replace": Back would otherwise open the link again and come straight back here.
  if (opened.data) return <Navigate to={PAGE_PATHS.lesson(opened.data.lessonId)} replace />;
  if (opened.isError) return <LessonLoadError error={opened.error} onRetry={() => opened.refetch()} />;
  return <Loading />;
}
