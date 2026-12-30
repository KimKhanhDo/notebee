/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { msw } from "msw/vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), msw()],
  test: {
    environment: "node",
    env: { TZ: "Australia/Melbourne" }, // dates on cards depend on the time zone
  },
});
