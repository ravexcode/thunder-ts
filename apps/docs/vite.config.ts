import { defineConfig } from "vite";
import { thunder } from "@thunderts/core/vite";

// The docs are static: no API, so the /api proxy is never used.
export default defineConfig({
  plugins: [thunder({ port: 3002 })],
});
