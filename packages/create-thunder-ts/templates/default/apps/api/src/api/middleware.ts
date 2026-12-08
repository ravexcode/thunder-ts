import { defineMiddleware } from "@thunderts/core/server";

/**
 * Runs around every endpoint, like Next.js middleware.ts.
 * Times each request and reports it in the Server-Timing header (see the browser's network tab).
 */
export const middleware = defineMiddleware(async ({ method, path, request, reply }, next) => {
  const start = performance.now();
  try {
    return await next();
  } finally {
    const ms = performance.now() - start;
    reply.header("Server-Timing", `app;dur=${ms.toFixed(1)}`);
    request.log.debug({ method, path, ms }, "handled");
  }
});
