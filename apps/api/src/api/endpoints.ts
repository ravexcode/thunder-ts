/**
 * Every backend endpoint lives here, keyed by "METHOD /path".
 * Served under /api. The frontend imports `Endpoints` for typed calls.
 */
import { defineEndpoints } from "@thunderts/core/server";
import * as users from "./handlers/users.js";

export const endpoints = defineEndpoints({
  "GET /health": () => ({ ok: true, time: new Date() }),

  "GET /users": users.list,
  "GET /users/:id": users.show,
  "POST /users": users.create,
  "PATCH /users/:id": users.update,
  "DELETE /users/:id": users.remove,
});

export type Endpoints = typeof endpoints;
