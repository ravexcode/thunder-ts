# Database with Prisma

The API uses **Prisma 7** with the `prisma-client` generator and a driver adapter. SQLite is the default, so there is nothing to install.

## Files

| File | Purpose |
| --- | --- |
| `apps/api/prisma/schema.prisma` | Models |
| `apps/api/prisma.config.ts` | Schema path, migrations path, seed command, `DATABASE_URL` |
| `apps/api/prisma/seed.ts` | Demo data |
| `apps/api/src/db.ts` | The shared `db` client |
| `apps/api/.env` | `DATABASE_URL`, created from `.env.example` |

```ts
// apps/api/src/db.ts
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client.js";

export const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
```

The client is generated into `src/generated/prisma`, which git ignores. `pnpm dev`, `build` and `typecheck` regenerate it.

## Change the schema

1. Edit `prisma/schema.prisma`.
2. Create and apply a migration:

```bash
pnpm db:migrate        # prisma migrate dev
```

3. Use the new fields. The generated types update, and so do the types the frontend sees.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm db:migrate` | Create and apply a migration in development |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm --filter @thunderts/api db:seed` | Load the demo data |
| `pnpm --filter @thunderts/api db:deploy` | Apply migrations in production |

## Switch to PostgreSQL

1. Set `provider = "postgresql"` in `schema.prisma`.
2. Set `DATABASE_URL` to your Postgres URL.
3. Replace the adapter in `db.ts`:

```ts
import { PrismaPg } from "@prisma/adapter-pg";
export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
```

4. Delete the SQLite migrations and run `pnpm db:migrate` to create new ones.
