# ⚡ ThunderTS

A Next.js-style, full-stack TypeScript monorepo framework.

| Layer | Stack |
| --- | --- |
| Frontend | Preact 11 + TailwindCSS 4, built with Vite 8 |
| Backend | Fastify 5 + Prisma 7 (SQLite by default) |
| Language | TypeScript 7 |
| Tooling | pnpm workspaces |

Unlike Next.js, routing is not driven by the file system. Every frontend route is declared in **`routes.ts`**, and every backend endpoint is declared in **`api/endpoints.ts`**. One place to look, one place to change. Endpoint types flow to the frontend, so API calls are checked end to end.

## Layout

```
ThunderTS/
├─ packages/core/            @thunderts/core: the framework
│  └─ src/
│     ├─ client/             defineRoutes, createApp, createApi, useApi
│     ├─ server/             defineEndpoints, endpoint, createServer, HttpError
│     ├─ vite/               thunder() Vite plugin (Preact + Tailwind + /api proxy)
│     └─ shared/types.ts     types shared by both sides
├─ apps/web/                 frontend
│  └─ src/
│     ├─ routes.ts           ← all routes
│     ├─ layouts/root.tsx
│     ├─ pages/
│     └─ lib/api.ts          typed API client
└─ apps/api/                 backend
   ├─ prisma/schema.prisma
   ├─ prisma.config.ts
   └─ src/
      ├─ api/endpoints.ts    ← all endpoints
      ├─ api/handlers/
      ├─ db.ts               Prisma client
      └─ main.ts             server entry
```

## Quick start

Requires Node 22+ and pnpm.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm db:migrate          # create the SQLite DB and the Prisma client
pnpm --filter @thunderts/api db:seed
pnpm dev                 # web on :3000, API on :3001
```

Open http://localhost:3000. In dev, Vite proxies `/api` to Fastify.

## Routes: `apps/web/src/routes.ts`

```ts
import { defineRoutes } from "@thunderts/core/client";
import RootLayout from "./layouts/root";

export default defineRoutes({
  layout: RootLayout,
  titleTemplate: "%s · ThunderTS",
  routes: [
    { path: "/", page: () => import("./pages/home"), title: "Home" },
    { path: "/users/:id", page: () => import("./pages/users/[id]"), title: "User" },
  ],
  notFound: () => import("./pages/not-found"),
});
```

- Each page is lazy-loaded into its own chunk.
- `:param` segments reach the page as `props.params`. Type them with `PageProps<{ id: string }>`.
- `layout` wraps every page. `error` renders when a page throws. `notFound` handles unknown URLs.
- Plain `<a href>` links navigate client-side.

## Endpoints: `apps/api/src/api/endpoints.ts`

```ts
import { defineEndpoints } from "@thunderts/core/server";
import * as users from "./handlers/users.js";

export const endpoints = defineEndpoints({
  "GET /health": () => ({ ok: true }),
  "GET /users/:id": users.show,
  "POST /users": users.create,
});

export type Endpoints = typeof endpoints;
```

Keys are `"METHOD /path"`, served under `/api`. A value is either:

- **A function** `(ctx) => result`. Inline handlers get `ctx.params` typed from the path. For handlers in other files, annotate with `Context<"/users/:id">`.
- **`endpoint({ body, query, status, handler })`** for validated input. `body` and `query` take any parser: a function, or any object with `parse()` (Zod, Valibot, ArkType...).

```ts
export const create = endpoint({
  body: z.object({ email: z.email(), name: z.string() }),
  status: 201,
  handler: ({ body }) => db.user.create({ data: body }),
});
```

Return a value to send it as JSON. Return nothing to send `204`. Throw `notFound()`, `badRequest()`, `conflict()` or `new HttpError(status, message)` for errors. Validation errors become `400` automatically.

## Typed API calls

```ts
// apps/web/src/lib/api.ts
import { createApi } from "@thunderts/core/client";
import type { Endpoints } from "@thunderts/api";
export const { api, useApi } = createApi<Endpoints>();
```

```tsx
const user = await api("GET /users/:id", { params: { id: "1" } }); // typed result
await api("POST /users", { body: { name, email } });               // body checked against the Zod schema

const { data, error, loading, refetch } = useApi("GET /users");     // hook
```

Missing params, wrong bodies and unknown endpoints are compile errors. `Date` fields are typed as `string`, because that is what JSON delivers.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Build core, then run core (watch), web and API together |
| `pnpm build` | Build core, API (`tsc`) and web (`vite build`) |
| `pnpm start` | Run the built API. It also serves `apps/web/dist` with SPA fallback |
| `pnpm typecheck` | Typecheck every package |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:studio` | Prisma Studio |

## Production

```bash
pnpm build
HOST=0.0.0.0 PORT=8080 pnpm start
```

One Fastify process serves both `/api/*` and the frontend. The server binds to `127.0.0.1` unless `HOST` is set.

## Switching databases

Edit `provider` in `apps/api/prisma/schema.prisma`, set `DATABASE_URL`, and replace the adapter in `apps/api/src/db.ts` (for example `@prisma/adapter-pg` for PostgreSQL).
