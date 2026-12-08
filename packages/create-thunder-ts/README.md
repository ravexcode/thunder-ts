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
- The Golden Glass design system: frosted glass over a black canvas lit by gold, with a UI kit at `/ui`.

## Options

| Option | Effect |
| --- | --- |
| `--no-install` | Copy the files only. Skip install and database setup |
| `--no-git` | Do not create a git repository |
| `--no-seed` | Do not add demo data |
| `-y`, `--yes` | Use defaults, ask nothing |

Requires Node.js 22 or later.
