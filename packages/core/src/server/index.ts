import Fastify, {
  type FastifyReply,
  type FastifyRequest,
  type FastifyInstance,
  type FastifyServerOptions,
  type RouteHandlerMethod,
} from "fastify";
import cors, { type FastifyCorsOptions } from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import fs from "node:fs";
import {
  ENDPOINT,
  HTTP_METHODS,
  type AnyEndpointDef,
  type Endpoint,
  type EndpointDef,
  type EndpointKey,
  type Handler,
  type Method,
  type Parser,
} from "../shared/types.js";

export * from "../shared/types.js";

/* ------------------------------------------------------------------ */
/* Definitions                                                         */
/* ------------------------------------------------------------------ */

/**
 * Declare every API endpoint in one place, keyed by `"METHOD /path"`.
 * Path params (`:id`) are typed on `ctx.params` for inline handlers.
 *
 * ```ts
 * export const endpoints = defineEndpoints({
 *   "GET /health": () => ({ ok: true }),
 *   "GET /users/:id": ({ params }) => db.user.findUnique({ where: { id: Number(params.id) } }),
 *   "POST /users": users.create,
 * });
 * ```
 */
export function defineEndpoints<
  const T extends { [K in keyof T]: K extends EndpointKey ? EndpointDef<K> : never },
>(endpoints: T): T {
  for (const key of Object.keys(endpoints)) parseKey(key);
  return endpoints;
}

/** An endpoint with validated `body`/`query` and an optional success status. */
export function endpoint<B = unknown, Q = unknown, R = unknown>(def: {
  body?: Parser<B>;
  query?: Parser<Q>;
  status?: number;
  handler: Handler<string, B, Q, R>;
}): Endpoint<B, Q, R> {
  return { ...def, [ENDPOINT]: true };
}

/* ------------------------------------------------------------------ */
/* Middleware                                                          */
/* ------------------------------------------------------------------ */

export interface MiddlewareContext {
  method: string;
  /** Path without the query string, e.g. `/api/users/1`. */
  path: string;
  request: FastifyRequest;
  reply: FastifyReply;
}

/**
 * Runs around every endpoint. Call `next()` to run the endpoint and get its result.
 * Return without calling `next()` to answer early, or throw an `HttpError`.
 */
export type Middleware = (ctx: MiddlewareContext, next: () => Promise<unknown>) => unknown;

/**
 * Declare API middleware in `api/middleware.ts`, like Next.js `middleware.ts`.
 *
 * ```ts
 * export const middleware = defineMiddleware(async ({ reply }, next) => {
 *   const start = performance.now();
 *   const result = await next();
 *   reply.header("Server-Timing", `app;dur=${(performance.now() - start).toFixed(1)}`);
 *   return result;
 * });
 * ```
 */
export function defineMiddleware(middleware: Middleware): Middleware {
  return middleware;
}

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message = "Bad request", details?: unknown) =>
  new HttpError(400, message, details);
export const unauthorized = (message = "Unauthorized") => new HttpError(401, message);
export const forbidden = (message = "Forbidden") => new HttpError(403, message);
export const notFound = (message = "Not found") => new HttpError(404, message);
export const conflict = (message = "Conflict") => new HttpError(409, message);

/* ------------------------------------------------------------------ */
/* Server                                                              */
/* ------------------------------------------------------------------ */

export interface ThunderServerOptions {
  /** The object exported by `api/endpoints.ts`. */
  endpoints: Readonly<Record<string, AnyEndpointDef>>;
  /** URL prefix for every endpoint. Default `/api`. */
  prefix?: string;
  /** Built frontend (e.g. `apps/web/dist`). Served with SPA fallback when it exists. */
  staticDir?: string;
  /** `true` enables CORS for every origin, or pass @fastify/cors options. */
  cors?: boolean | FastifyCorsOptions;
  /** Fastify options (logger, trustProxy, ...). */
  fastify?: FastifyServerOptions;
  /** Runs around every endpoint, in order. See `defineMiddleware`. */
  middleware?: Middleware | Middleware[];
  /** Hook to register extra plugins before endpoints are mounted. */
  setup?: (app: FastifyInstance) => void | Promise<void>;
}

export async function createServer(options: ThunderServerOptions): Promise<FastifyInstance> {
  const prefix = normalizePrefix(options.prefix ?? "/api");
  const middleware = options.middleware === undefined ? [] : [options.middleware].flat();
  const app = Fastify({ logger: true, ...options.fastify });

  if (options.cors) {
    await app.register(cors, options.cors === true ? { origin: true } : options.cors);
  }
  await options.setup?.(app);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply.status(error.status).send({ error: error.message, details: error.details });
    }
    if (isValidationError(error)) {
      return reply.status(400).send({ error: "Validation failed", details: error.issues });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return reply
      .status(status)
      .send({ error: status >= 500 ? "Internal server error" : (error as Error).message });
  });

  await app.register(
    (api, _opts, done) => {
      for (const [key, def] of Object.entries(options.endpoints)) {
        const { method, url } = parseKey(key);
        api.route({ method, url, handler: toFastifyHandler(def, middleware) });
      }
      done();
    },
    { prefix },
  );

  const staticDir = options.staticDir && path.resolve(options.staticDir);
  const hasStatic = !!staticDir && fs.existsSync(path.join(staticDir, "index.html"));
  if (hasStatic) {
    await app.register(fastifyStatic, { root: staticDir, wildcard: false });
  }

  app.setNotFoundHandler((request, reply) => {
    const isApi = request.url === prefix || request.url.startsWith(`${prefix}/`);
    if (hasStatic && staticDir && request.method === "GET" && !isApi) {
      return reply.type("text/html").sendFile(pageFor(staticDir, request.url));
    }
    return reply.status(404).send({ error: `Route ${request.method} ${request.url} not found` });
  });

  return app;
}

export async function startServer(
  app: FastifyInstance,
  { port = Number(process.env.PORT ?? 3001), host = process.env.HOST ?? "127.0.0.1" } = {},
): Promise<void> {
  try {
    await app.listen({ port, host });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => void app.close().then(() => process.exit(0)));
  }
}

/** Print the endpoint table, like Next.js's route summary. */
export function listEndpoints(endpoints: Record<string, unknown>, prefix = "/api"): string[] {
  return Object.keys(endpoints).map((key) => {
    const { method, url } = parseKey(key);
    return `${method.padEnd(6)} ${normalizePrefix(prefix)}${url === "/" ? "" : url}`;
  });
}

/* ------------------------------------------------------------------ */
/* Internals                                                           */
/* ------------------------------------------------------------------ */

function toFastifyHandler(def: AnyEndpointDef, middleware: Middleware[] = []): RouteHandlerMethod {
  const ep: Endpoint | undefined = isEndpoint(def) ? def : undefined;
  const handler = (ep ? ep.handler : def) as Handler;

  return async (request, reply) => {
    // Promise.resolve().then() turns parser errors into rejections the middleware can catch.
    const run = () =>
      Promise.resolve().then(() =>
        handler({
          params: (request.params ?? {}) as Record<string, string>,
          body: ep?.body ? runParser(ep.body, request.body) : request.body,
          query: ep?.query ? runParser(ep.query, request.query) : request.query,
          request,
          reply,
        }),
      );
    const mwCtx: MiddlewareContext = { method: request.method, path: request.url.split("?")[0], request, reply };
    const chain = middleware.reduceRight<() => Promise<unknown>>(
      (next, mw) => () => Promise.resolve().then(() => mw(mwCtx, next)),
      run,
    );
    const result = await chain();
    if (reply.sent) return reply;
    if (result === undefined) return reply.status(ep?.status ?? 204).send();
    reply.status(ep?.status ?? 200);
    return result;
  };
}

/**
 * HTML file for a frontend URL: the prerendered `<path>/index.html` when it exists, else the
 * SPA shell (`200.html` from prerendering, or `index.html`).
 */
export function pageFor(staticDir: string, url: string): string {
  let clean: string;
  try {
    clean = decodeURIComponent(url.split(/[?#]/)[0]);
  } catch {
    clean = "/";
  }
  const file = path.resolve(staticDir, `.${path.posix.normalize(clean)}`, "index.html");
  if (file.startsWith(staticDir + path.sep) && fs.existsSync(file)) return path.relative(staticDir, file);
  return fs.existsSync(path.join(staticDir, "200.html")) ? "200.html" : "index.html";
}

function runParser<T>(parser: Parser<T>, input: unknown): T {
  return typeof parser === "function" ? parser(input) : parser.parse(input);
}

function isEndpoint(def: unknown): def is Endpoint {
  return typeof def === "object" && def !== null && ENDPOINT in def;
}

function isValidationError(error: unknown): error is { issues: unknown } {
  return (
    typeof error === "object" &&
    error !== null &&
    "issues" in error &&
    Array.isArray((error).issues)
  );
}

function parseKey(key: string): { method: Method; url: string } {
  const match = /^([A-Z]+)\s+(\/\S*)$/.exec(key.trim());
  const method = match?.[1] as Method | undefined;
  if (!match || !method || !HTTP_METHODS.includes(method)) {
    throw new Error(
      `[thunderts] Invalid endpoint key "${key}". Use "METHOD /path" with one of ${HTTP_METHODS.join(", ")}.`,
    );
  }
  return { method, url: match[2] };
}

function normalizePrefix(prefix: string): string {
  const p = `/${prefix.replace(/^\/+|\/+$/g, "")}`;
  return p === "/" ? "" : p;
}
