# Deployment

## Build

```bash
pnpm build
```

This compiles core and the API with `tsc` and builds the web app and these docs with Vite.

## Run

```bash
HOST=0.0.0.0 PORT=8080 pnpm start
```

One Fastify process serves both the API under `/api` and the built web app from `apps/web/dist`. Any other `GET` request falls back to `index.html`, so client routes work on reload.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | Port to listen on |
| `HOST` | `127.0.0.1` | Interface. Set `0.0.0.0` in containers |
| `DATABASE_URL` | `file:./dev.db` | Prisma connection string |
| `LOG_LEVEL` | `info` | Fastify log level |

> **Warning:** The server binds to `127.0.0.1` unless `HOST` is set. Inside Docker or on a VM, set `HOST=0.0.0.0` or the server will not be reachable.

## Migrations

Apply migrations before starting a new release:

```bash
pnpm --filter @thunderts/api db:deploy
```

## Docs

The docs build to static files in `apps/docs/dist`, one prerendered HTML file per page, plus `404.html`, `sitemap.xml` and `robots.txt`. Every docs URL is prerendered, so no SPA fallback is needed.

On Vercel, create a project with the root directory `apps/docs`. `apps/docs/vercel.json` installs the workspace, builds `@thunderts/core` and then the docs. Set `THUNDER_SITE_URL` to your custom domain. Without it, the build uses the Vercel production URL.

For a frontend with dynamic routes that are not prerendered, rewrite unknown paths to `/200.html` on the host.
