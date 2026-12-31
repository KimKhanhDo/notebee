import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../../../api/client";
import { refresh } from "../../../api/queries";
import { PAGE_PATHS } from "../../../constants/pagePaths";

export function useDeleteLesson(lessonId: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => api.deleteLesson(lessonId),
    // Replaced, so that Back does not lead to a lesson that is gone.
    onSuccess: () => refresh.lessonDeleted(qc, lessonId, () => navigate(PAGE_PATHS.lessons, { replace: true })),
  });
}
