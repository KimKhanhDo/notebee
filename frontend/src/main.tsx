import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { createQueryClient } from "./api/queries";
import { router, sessionEnded } from "./router";
import { mustExist } from "./lib/mustExist";
import { startTheme } from "./lib/theme";
import { guardAgainstTranslation } from "./translateGuard";
import "./theme.css";
import "./index.css";

guardAgainstTranslation();
startTheme();

// Mock the API in dev (P2-P3). Set VITE_USE_MOCKS=false to hit a real backend (P4).
async function enableMocks() {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCKS === "false") return;
  const { network } = await import("virtual:msw");
  const { handlers } = await import("./mocks/handlers");
  const { trackCancels } = await import("./mocks/cancel");
  trackCancels(); // lets the mock see "Cancel" on the S2 waiting screen
  network.configure({ handlers });
  await network.enable();
}

const queryClient = createQueryClient(() => sessionEnded(router, queryClient));

void enableMocks().then(() => {
  createRoot(mustExist(document.getElementById("root"))).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
});
