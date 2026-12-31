import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { refresh } from "../../api/queries";

export function useSaveAiKey(onSaved: () => void, onFailed: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => api.saveAiKey(key),
    gcTime: 0, // what was sent is the full key: do not keep it once the form is gone
    onSuccess: (savedKey) => {
      refresh.aiKeySaved(qc, savedKey);
      onSaved();
    },
    onError: onFailed,
  });
}

export function useRemoveAiKey(onRemoved: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.removeAiKey(),
    onSuccess: () => {
      refresh.aiKeyRemoved(qc);
      onRemoved();
    },
  });
}
