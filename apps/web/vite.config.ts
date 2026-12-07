import { defineConfig } from "vite";
import { thunder } from "@thunderts/core/vite";

export default defineConfig({
  plugins: [thunder({ port: 3000, apiTarget: "http://localhost:3001" })],
});
