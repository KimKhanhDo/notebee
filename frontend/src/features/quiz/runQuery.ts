// A run is drawn or read once: no refetch on focus or reconnect, and gcTime 0 so that a kind chosen
// again starts a fresh run.
export const ASK_ONCE = {
  staleTime: Infinity,
  gcTime: 0,
  retry: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;
