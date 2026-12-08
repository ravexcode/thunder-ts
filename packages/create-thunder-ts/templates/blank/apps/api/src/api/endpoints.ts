/**
 * Every backend endpoint lives here, keyed by "METHOD /path".
 * Served under /api. The frontend imports `Endpoints` for typed calls.
 */
import { defineEndpoints } from "@thunderts/core/server";

export const endpoints = defineEndpoints({
  "GET /health": () => ({ ok: true }),
});

export type Endpoints = typeof endpoints;
