# ⚡ ThunderTS

A Next.js-style, full-stack TypeScript monorepo framework.

| Layer | Stack |
| --- | --- |
| Frontend | Preact 11 + TailwindCSS 4, built with Vite 8 |
| Backend | Fastify 5 + Prisma 7 (SQLite by default) |
| Language | TypeScript 7 |
| Tooling | pnpm workspaces, Jest 30, ESLint 10 with type-aware rules |
| Design | Golden Glass: frosted glass over a black canvas lit by gold (`packages/ui`) |
| Docs | Documentation site in `apps/docs` (http://localhost:3002) |

Unlike Next.js, routing is not driven by the file system. Every frontend route is declared in **`routes.ts`**, and every backend endpoint is declared in **`api/endpoints.ts`**. One place to look, one place to change. Endpoint types flow to the frontend, so API calls are checked end to end.

## Layout

```
ThunderTS/
├─ packages/create-thunder-ts/  `pnpm create thunder-ts` CLI
├─ packages/ui/              @thunderts/ui: Golden Glass design system
├─ packages/core/            @thunderts/core: the framework
│  └─ src/
│     ├─ client/             defineRoutes, createApp, createApi, Link, ThunderImage, Script, Form, router hooks, metadata
│     ├─ server/             defineEndpoints, endpoint, defineMiddleware, createServer, HttpError
│     ├─ vite/               thunder() Vite plugin (Preact, Tailwind, /api proxy, auto-imports, @/ alias)
│     ├─ auto-imports.ts     names that need no import, shared by Vite and Jest
│     ├─ prerender.tsx       build-time static HTML, sitemap and robots.txt
│     └─ shared/types.ts     types shared by both sides
├─ apps/docs/                documentation site (Markdown in src/content)
├─ apps/web/                 frontend
│  ├─ public/               static files served at /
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

## Create an app

```bash
pnpm create thunder-ts my-app
cd my-app
pnpm dev
```

The default template is a clicker: each click calls the API, and the page counts requests and response times. `--blank` gives the same setup with an empty page. `npm create thunder-ts@latest my-app` works too. The CLI copies the template, installs dependencies, builds the framework, creates the database, and makes the first git commit. Options: `--blank`, `--no-install`, `--no-git`, `--yes`.

The CLI lives in `packages/create-thunder-ts`. The template apps live in its `templates/default` and `templates/blank`. `pnpm pack` there copies this repo's tracked files into `template/<name>/`, swaps the demo app for the template's files, and builds the package.

## Install from this repository

Requires Node 22+ and git. The installer enables pnpm through corepack when it is missing.

The repository is private, so sign in to GitHub first (`gh auth login`).

**New project** (clone, install, set up the database, and start a fresh git history):

```bash
gh api repos/ravexcode/thunder-ts/contents/scripts/install.sh -H "Accept: application/vnd.github.raw" \
  | bash -s -- my-app --fresh
```

**Existing checkout:**

```bash
git clone https://github.com/ravexcode/thunder-ts.git && cd thunder-ts
pnpm bootstrap           # same as: bash scripts/install.sh
```

**Windows (PowerShell):**

```powershell
./scripts/install.ps1                         # inside a checkout
./install.ps1 -Target my-app -Fresh           # new project
```

| Installer option | Effect |
| --- | --- |
| `--fresh` | Start a new git history, so the clone becomes your own project |
| `--no-seed` | Skip the demo data |
| `--check` | Run typecheck, lint and tests after installing |
| `--repo URL` | Clone from another repository (a fork, or an SSH URL) |

The installer copies `apps/api/.env.example` to `.env`, builds `@thunderts/core`, generates the Prisma client, applies the migrations and seeds demo data. Then:

```bash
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

## Essentials, without imports

The Next.js building blocks come built in, and you never import them. Neither Preact hooks nor `@thunderts/ui` components need imports.

```tsx
export const metadata: Metadata = { title: "Users", description: "Everyone on the team" };

export default function Users() {
  const [query, setQuery] = useState("");
  const router = useRouter();
  return (
    <Card>
      <ThunderImage src="/team.jpg" alt="The team" width={800} height={400} preload />
      <Form action="/search"><Input name="q" value={query} onInput={(e) => setQuery(e.currentTarget.value)} /></Form>
      <Link href="/users/1" prefetch>Ada</Link>
      <Button onClick={() => router.push("/users/new")}>Add user</Button>
    </Card>
  );
}
```

| Feature | Next.js equivalent |
| --- | --- |
| `<Link href replace scroll prefetch onNavigate>` | `next/link` |
| `<ThunderImage src alt width height fill sizes preload placeholder="blur" loader>` | `next/image` |
| `<Script strategy="afterInteractive" \| "lazyOnload" onLoad onReady>` | `next/script` |
| `<Form action="/search">` or `<Form action={fn}>` | `next/form` |
| `useRouter()`, `usePathname()`, `useSearchParams()`, `useParams()` | `next/navigation` |
| `redirect()`, `notFound()` while rendering | `next/navigation` |
| `export const metadata`, `useMetadata()` | `metadata`, `generateMetadata` |
| `THUNDER_PUBLIC_*` env variables | `NEXT_PUBLIC_*` |
| `@/` alias for `src/` | `@/` |
| Static HTML per route at build time, with `generateStaticParams` | Static rendering |
| `sitemap.xml`, `robots.txt`, canonical and Open Graph tags | `sitemap`, `robots`, `metadata` |
| `apps/web/public/` served at `/` | `public/` |

The `thunder()` Vite plugin adds the missing imports at compile time, and writes `thunder-env.d.ts` (commit it) so TypeScript knows the globals. Jest does the same through `preset({ autoImport: true })`. A local declaration or import always wins. Details: `apps/docs/src/content/essentials.md`.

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
| `pnpm dev` | Build core, then run core (watch), web (3000), API (3001) and docs (3002) |
| `pnpm build` | Build core, API (`tsc`) and web (`vite build`) |
| `pnpm start` | Run the built API. It also serves `apps/web/dist`: prerendered pages, then the SPA shell |
| `pnpm typecheck` | Typecheck every package with TypeScript 7 |
| `pnpm lint` | ESLint with type-aware rules (`lint:fix` to autofix) |
| `pnpm test` | Jest for every package (`test:watch`, `test:coverage`) |
| `pnpm check` | typecheck, lint and test |
| `pnpm bootstrap` | Run the installer in this checkout |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:studio` | Prisma Studio |

## Testing

Jest 30 runs every workspace from the root `jest.config.js`. Tests run as native ES modules, and SWC compiles TypeScript and TSX.

| Workspace | Environment | What the tests cover |
| --- | --- | --- |
| `packages/core/test` | node | Server: routing, validation, errors, static fallback. Typed API client |
| `apps/api/test` | node | Every endpoint against a throwaway SQLite DB (`test.db`, rebuilt per run) |
| `apps/web/test` | jsdom | UI components and `routes.ts` pages, with Testing Library |

Import test helpers from `@jest/globals`:

```ts
import { describe, expect, it } from "@jest/globals";
```

## Linting and type checks

`eslint.config.js` uses `typescript-eslint`'s `recommendedTypeChecked` and `stylisticTypeChecked` sets. These rules run the TypeScript checker, so they catch floating promises, unsafe `any` and misused async callbacks.

TypeScript 7 is the native compiler and has no JavaScript API. `.pnpmfile.cjs` gives the typescript-eslint packages Microsoft's `@typescript/typescript6` API package instead. The rest of the repo compiles with TypeScript 7.

## Golden Glass design

Frosted glass panels over a black canvas lit by gold and ember light. The design system lives in `packages/ui` and is shared by the web app and the docs. Visit `/ui` in the web app for the live kit.

- **Tokens and utilities:** `packages/ui/src/theme.css`. `gold`, `ember` and `ink` scales, Poppins and JetBrains Mono, plus `glass`, `glass-subtle`, `text-silver`, `text-gold-gradient` and `text-watermark`.
- **Components:** `Backdrop`, `Watermark`, `Card`, `Button`, `IconButton`, `Input`, `Badge`, `Alert`, `Spinner`.

To re-theme every app, change the color values in `theme.css`.

## Docs

`apps/docs` is a ThunderTS app that documents ThunderTS. Pages are Markdown files in `apps/docs/src/content`, and the sidebar order lives in `src/lib/nav.ts`. It has search (press `/`), an "On this page" list and copy buttons on code blocks.

## Production

```bash
pnpm build
HOST=0.0.0.0 PORT=8080 pnpm start
```

One Fastify process serves both `/api/*` and the frontend. The server binds to `127.0.0.1` unless `HOST` is set.

## Switching databases

Edit `provider` in `apps/api/prisma/schema.prisma`, set `DATABASE_URL`, and replace the adapter in `apps/api/src/db.ts` (for example `@prisma/adapter-pg` for PostgreSQL).
