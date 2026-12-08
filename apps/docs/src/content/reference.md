# API reference

## @thunderts/core/server

| Export | Signature |
| --- | --- |
| `defineEndpoints` | `(endpoints) => endpoints`. Keys are `"METHOD /path"` |
| `endpoint` | `({ body?, query?, status?, handler }) => Endpoint` |
| `createServer` | `(options) => Promise<FastifyInstance>` |
| `startServer` | `(app, { port?, host? }) => Promise<void>` |
| `listEndpoints` | `(endpoints, prefix?) => string[]`. Prints the endpoint table |
| `HttpError` | `new HttpError(status, message, details?)` |
| `badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict` | Error helpers |
| `Context<Path, Body, Query>` | The handler context type |
| `Handler<Path, Body, Query, Result>` | The handler function type |

## @thunderts/core/client

| Export | Signature |
| --- | --- |
| `defineRoutes` | `(config) => config` |
| `createApp` | `(config, selector = "#app") => void` |
| `createRouter` | `(config) => ComponentType`. The app component, for tests |
| `createApi` | `<Endpoints>(options?) => { api, useApi }` |
| `ApiError` | `status`, `message`, `data` |
| `useLocation` | `{ path, url, query, route(url) }` |
| `useRoute` | `{ params, path, query }` of the current route |
| `PageProps<Params>` | Props a page receives |

## @thunderts/core/vite

| Export | Signature |
| --- | --- |
| `thunder` | `({ port?, apiTarget?, apiPrefix?, tailwind? }) => Plugin[]` |

Defaults: port `3000`, API target `http://localhost:3001` (or `THUNDER_API_URL`), prefix `/api`.

## @thunderts/core/types

| Export | Meaning |
| --- | --- |
| `PathParams<"/a/:x/b/:y">` | `{ x: string; y: string }` |
| `Jsonify<T>` | `T` after JSON serialization: `Date` becomes `string` |
| `ResponseOf<Def>` | What an endpoint returns over the wire |
| `Method` | `"GET" \| "POST" \| "PUT" \| "PATCH" \| "DELETE"` |

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Core in watch mode, web on 3000, API on 3001, docs on 3002 |
| `pnpm build` | Build every package |
| `pnpm start` | Run the built API, which also serves the web app |
| `pnpm check` | typecheck, lint and test |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:studio` | Prisma Studio |
| `pnpm bootstrap` | Run the installer in this checkout |
