# Introduction

ThunderTS is a full-stack TypeScript framework in the spirit of Next.js. It ships as a pnpm monorepo with a frontend, a backend and the framework itself.

| Layer | Stack |
| --- | --- |
| Frontend | Preact 11, Tailwind CSS 4, Vite 8 |
| Backend | Fastify 5, Prisma 7 (SQLite by default), Zod |
| Language | TypeScript 7 |
| Quality | Jest 30, ESLint 10 with type-aware rules |
| Design | Golden Glass: frosted glass over a black canvas lit by gold |

## Two files hold the map

Next.js derives routes from the file system. ThunderTS keeps them in two explicit files instead:

- **`apps/web/src/routes.ts`** declares every page.
- **`apps/api/src/api/endpoints.ts`** declares every endpoint.

You always know where to look, and a code review shows every new URL in one diff.

## Types cross the wire

The frontend imports the type of the endpoint map. Every call is checked at compile time:

```ts
const user = await api("GET /users/:id", { params: { id: "1" } });
//    ^? { id: number; name: string; email: string; createdAt: string; posts: ... }

await api("GET /users/:id");             // error: params is required
await api("POST /users", { body: {} });  // error: name and email are missing
```

`Date` fields arrive typed as `string`, because that is what JSON delivers.

## Next steps

- [Install ThunderTS](/docs/installation) and run the demo.
- Read [Project structure](/docs/project-structure) for a tour of the repo.
