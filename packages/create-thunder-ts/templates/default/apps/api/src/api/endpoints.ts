/**
 * Every backend endpoint lives here, keyed by "METHOD /path".
 * Served under /api. The frontend imports `Endpoints` for typed calls.
 */
import { defineEndpoints } from "@thunderts/core/server";
import * as clicks from "./handlers/clicks.js";

export const endpoints = defineEndpoints({
  "GET /health": () => ({ ok: true }),

  "GET /clicks": clicks.total,
  "POST /clicks": clicks.add,
});

export type Endpoints = typeof endpoints;
