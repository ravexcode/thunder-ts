# Typed API client

## Create the client

`apps/web/src/lib/api.ts` creates the client once, typed against the backend's endpoint map:

```ts
import { createApi } from "@thunderts/core/client";
import type { Endpoints } from "@thunderts/api";

export const { api, useApi } = createApi<Endpoints>({ baseUrl: "/api" });
```

The import is type-only. No backend code reaches the browser bundle.

## api()

`api(key, options)` calls one endpoint and returns its typed result:

```ts
const users = await api("GET /users", { query: { q: "ada", take: 10 } });
const user = await api("GET /users/:id", { params: { id: "1" } });
const created = await api("POST /users", { body: { name: "Ada", email: "ada@example.com" } });
await api("DELETE /users/:id", { params: { id: "1" } }); // resolves to undefined (204)
```

| Option | When it is required |
| --- | --- |
| `params` | The path has `:params` |
| `body` | The endpoint validates a body |
| `query` | The endpoint validates a query |
| `headers` | Never |
| `signal` | Never. An `AbortSignal` to cancel the request |

## Errors

A response with a status of 400 or more throws an `ApiError`:

```ts
import { ApiError } from "@thunderts/core/client";

try {
  await api("POST /users", { body: { name, email } });
} catch (err) {
  if (err instanceof ApiError) {
    console.log(err.status, err.message, err.data);
  }
}
```

`err.message` is the server's `error` field when it sends one.

## useApi()

`useApi` fetches on mount and refetches when its options change:

```tsx
export default function Users() {
  const { data, error, loading, refetch } = useApi("GET /users", { query: { take: 50 } });

  if (loading && !data) return <Spinner />;
  if (error) return <Alert tone="danger">{error.message}</Alert>;
  return <ul>{data?.map((u) => <li key={u.id}>{u.name}</li>)}</ul>;
}
```

It aborts the request when the component unmounts or the options change.

## Client options

| Option | Default | Purpose |
| --- | --- | --- |
| `baseUrl` | `/api` | Prefix for every request |
| `headers` | none | `() => Record<string, string>`, called per request. Use it for auth tokens |
| `fetch` | `globalThis.fetch` | Custom fetch, for tests or server-side calls |
