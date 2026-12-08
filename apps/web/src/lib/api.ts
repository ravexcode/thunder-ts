import type { Endpoints } from "@thunderts/api";

/** Typed against apps/api/src/api/endpoints.ts. */
export const { api, useApi } = createApi<Endpoints>({ baseUrl: "/api" });
