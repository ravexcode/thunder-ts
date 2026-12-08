import { defineMiddleware } from "@thunderts/core/server";

/**
 * Runs around every endpoint, like Next.js middleware.ts.
 * Call `next()` to run the endpoint, return early to answer yourself, or throw an HttpError.
 */
export const middleware = defineMiddleware((_ctx, next) => next());
