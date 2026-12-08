# create-thunder-ts

Create a [ThunderTS](https://github.com/ravexcode/thunder-ts) app: a full-stack TypeScript monorepo with a Preact + Tailwind frontend, a Fastify + Prisma backend, and end-to-end types.

```bash
pnpm create thunder-ts my-app
cd my-app
pnpm dev
```

`npm create thunder-ts@latest my-app` and `npx create-thunder-ts my-app` work too. The generated app uses pnpm workspaces, and the CLI enables pnpm through corepack when it is missing.

## What you get

- `apps/web`: Preact 11, Tailwind 4, Vite 8. Every route is declared in `src/routes.ts`.
- `apps/api`: Fastify 5, Prisma 7 (SQLite). Every endpoint is declared in `src/api/endpoints.ts`.
- `packages/core`: the ThunderTS framework, included in your repo.
- Typed API calls from the frontend, checked at compile time.
- Jest tests, type-aware ESLint, TypeScript 7, and a CI workflow.
- The Golden Glass design system: frosted glass over a black canvas lit by gold (`packages/ui`).
- Next.js-style essentials (`Link`, `ThunderImage`, `Script`, `Form`, router hooks, metadata) that need no imports.

## Templates

| Template | Command | What you get |
| --- | --- | --- |
| default | `pnpm create thunder-ts my-app` | A clicker on the home page. Each click sends `POST /api/clicks`, and the page shows requests made, last, average, fastest and slowest response time, and failures. The total is saved with Prisma |
| blank | `pnpm create thunder-ts my-app --blank` | The same project setup with an empty home page, `GET /api/health` and an empty Prisma schema |

Both templates contain the same files:

```
apps/web/src/main.ts              mounts the app
apps/web/src/routes.ts            every route
apps/web/src/global.css           Tailwind and the Golden Glass theme
apps/web/src/pages/home.tsx       the home page (Preact)
apps/api/src/api/endpoints.ts     every endpoint
apps/api/src/api/middleware.ts    runs around every endpoint
apps/api/src/api/handlers/        endpoint handlers (default template)
```

## Options

| Option | Effect |
| --- | --- |
| `--blank` | Use the blank template |
| `--no-install` | Copy the files only. Skip install and database setup |
| `--no-git` | Do not create a git repository |
| `-y`, `--yes` | Use defaults, ask nothing |

Requires Node.js 22 or later.
