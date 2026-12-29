/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { msw } from "msw/vite";

export default defineConfig({
  // msw() serves the mock Service Worker in dev; no worker file is committed.
  plugins: [react(), tailwindcss(), msw()],
  test: {
    environment: "node", // screen tests opt in with a "@vitest-environment jsdom" comment
    env: { TZ: "Australia/Melbourne" }, // dates on cards depend on the time zone
  },
});
