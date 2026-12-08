# Testing with Jest

Jest 30 runs every workspace from the root:

```bash
pnpm test             # build core, then run every project
pnpm test:watch
pnpm test:coverage
```

Tests run as native ES modules, and SWC compiles TypeScript and TSX. No TypeScript compiler API is needed, so it works with TypeScript 7.

## Projects

| Workspace | Environment | What the tests cover |
| --- | --- | --- |
| `packages/core/test` | node | Routing, validation, errors, static fallback, the typed client |
| `packages/create-thunder-ts/test` | node | Scaffolding and package names |
| `apps/api/test` | node | Every endpoint against a throwaway SQLite database |
| `apps/web/test` | jsdom | UI components and the pages in `routes.ts` |
| `apps/docs/test` | jsdom | Markdown rendering, search and navigation |

Import the test helpers explicitly:

```ts
import { describe, expect, it, jest } from "@jest/globals";
```

## Test endpoints

Build the server from the real endpoint map and use Fastify's `inject`. No port is opened:

```ts
import { createServer } from "@thunderts/core/server";
import { endpoints } from "../src/api/endpoints.js";

const app = await createServer({ endpoints, fastify: { logger: false } });

it("creates a user", async () => {
  const res = await app.inject({ method: "POST", url: "/api/users", payload: { name: "Ada", email: "ada@example.com" } });
  expect(res.statusCode).toBe(201);
});
```

API tests use `apps/api/test.db`. The global setup deletes it and applies the migrations before each run.

## Test components

```tsx
import { render, screen } from "@testing-library/preact";
import { Button } from "@thunderts/ui";

it("is disabled while loading", () => {
  render(<Button loading>Save</Button>);
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
});
```

`@testing-library/jest-dom` matchers such as `toBeDisabled` and `toHaveAttribute` are loaded by `test/setup.ts`.
