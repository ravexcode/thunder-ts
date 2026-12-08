# Endpoints: api/endpoints.ts

Every backend endpoint is declared in `apps/api/src/api/endpoints.ts`, keyed by `"METHOD /path"`.

```ts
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
```

Endpoints are served under `/api`, so `"GET /users"` answers at `/api/users`. The methods are `GET`, `POST`, `PUT`, `PATCH` and `DELETE`. A malformed key throws at startup.

## Handlers

A handler receives a context object:

| Field | Contents |
| --- | --- |
| `params` | Path params. Typed from the key for inline handlers |
| `body` | Parsed request body, or the validated body for `endpoint()` |
| `query` | Query string, or the validated query for `endpoint()` |
| `request` | The Fastify request |
| `reply` | The Fastify reply |

What the handler returns decides the response:

- A value is sent as JSON with status `200`, or the endpoint's `status`.
- `undefined` sends `204 No Content`.
- A thrown `HttpError` sends its status. See [Validation and errors](/docs/validation-and-errors).

## Handlers in other files

Inline handlers get typed params automatically. For handlers in their own file, annotate the context with the path:

```ts
import { notFound, type Context } from "@thunderts/core/server";
import { db } from "../../db.js";

export async function show({ params }: Context<"/users/:id">) {
  const user = await db.user.findUnique({ where: { id: Number(params.id) } });
  if (!user) throw notFound(`User ${params.id} not found`);
  return user;
}
```

## Middleware

`api/middleware.ts` runs around every endpoint, like `middleware.ts` in Next.js. Call `next()` to run the endpoint and get its result. Return early to answer yourself, or throw an `HttpError`.

```ts
import { defineMiddleware, unauthorized } from "@thunderts/core/server";

export const middleware = defineMiddleware(async ({ method, path, request, reply }, next) => {
  if (path.startsWith("/api/admin") && !request.headers.authorization) throw unauthorized();

  const start = performance.now();
  try {
    return await next();
  } finally {
    reply.header("Server-Timing", `app;dur=${(performance.now() - start).toFixed(1)}`);
  }
});
```

Pass it to the server with `createServer({ endpoints, middleware })`. An array runs in order, the first one outermost.

## The server

`main.ts` builds and starts Fastify:

```ts
const app = await createServer({
  endpoints,
  middleware,
  prefix: "/api",
  staticDir: path.resolve(here, "../../web/dist"),
});
await startServer(app);
```

| Option | Default | Purpose |
| --- | --- | --- |
| `endpoints` | required | The map from `endpoints.ts` |
| `middleware` | none | One middleware or an array. See above |
| `prefix` | `/api` | URL prefix for every endpoint |
| `staticDir` | none | Built frontend, served with SPA fallback |
| `cors` | off | `true` or `@fastify/cors` options |
| `fastify` | `{ logger: true }` | Fastify options |
| `setup` | none | `(app) => …` to register plugins before the endpoints |

`startServer` listens on `PORT` (default `3001`) and `HOST` (default `127.0.0.1`), and closes cleanly on `SIGINT` and `SIGTERM`.
