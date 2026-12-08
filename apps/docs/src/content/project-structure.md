# Project structure

```text
thunder-ts/
├─ apps/
│  ├─ web/                    Frontend (Preact + Tailwind)
│  │  └─ src/
│  │     ├─ routes.ts         every page
│  │     ├─ layouts/root.tsx
│  │     ├─ pages/
│  │     └─ lib/api.ts        typed API client
│  ├─ api/                    Backend (Fastify + Prisma)
│  │  ├─ prisma/schema.prisma
│  │  └─ src/
│  │     ├─ api/endpoints.ts  every endpoint
│  │     ├─ api/handlers/
│  │     ├─ db.ts
│  │     └─ main.ts
│  └─ docs/                   This documentation site
├─ packages/
│  ├─ core/                   @thunderts/core: the framework
│  ├─ ui/                     @thunderts/ui: Golden Glass components
│  └─ create-thunder-ts/      the `pnpm create` CLI
├─ eslint.config.js
├─ jest.config.js
└─ pnpm-workspace.yaml
```

## Packages

### @thunderts/core

The framework. It has four entry points:

| Import | Contents |
| --- | --- |
| `@thunderts/core/client` | `defineRoutes`, `createApp`, `createRouter`, `createApi`, `useLocation`, `useRoute` |
| `@thunderts/core/server` | `defineEndpoints`, `endpoint`, `createServer`, `startServer`, `HttpError` and helpers |
| `@thunderts/core/vite` | `thunder()`: Preact, Tailwind and the `/api` proxy in one Vite plugin |
| `@thunderts/core/types` | Shared types such as `Jsonify` and `PathParams` |

Core compiles to `dist/`. `pnpm dev` builds it first and then watches it.

### @thunderts/ui

The Golden Glass design system: theme tokens in `theme.css` and Preact components. It ships as source, and each app's Tailwind build scans it. See [Golden Glass UI](/docs/golden-glass).
