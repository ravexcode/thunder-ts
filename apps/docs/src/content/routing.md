# Routing: routes.ts

Every page of the frontend is declared in `apps/web/src/routes.ts`.

```ts
import { defineRoutes } from "@thunderts/core/client";
import RootLayout from "./layouts/root";
import ErrorPage from "./pages/error";

export default defineRoutes({
  layout: RootLayout,
  error: ErrorPage,
  titleTemplate: "%s · ThunderTS",
  defaultTitle: "ThunderTS",
  routes: [
    { path: "/", page: () => import("./pages/home"), title: "Home" },
    { path: "/users", page: () => import("./pages/users/index"), title: "Users" },
    { path: "/users/:id", page: () => import("./pages/users/[id]"), title: "User" },
  ],
  notFound: () => import("./pages/not-found"),
});
```

`main.ts` mounts it:

```ts
import { createApp } from "@thunderts/core/client";
import routes from "./routes";
import "./app.css";

createApp(routes); // mounts into #app
```

## Route options

| Field | Type | Purpose |
| --- | --- | --- |
| `path` | `string` | URL pattern: `/`, `/users/:id`, `/docs/:slug*` |
| `page` | `() => import(...)` | The page module. Each page becomes its own chunk |
| `title` | `string` | Document title, passed through `titleTemplate` |

## Config options

| Field | Purpose |
| --- | --- |
| `layout` | Component that wraps every page. Imported eagerly, so it never flashes |
| `error` | Rendered when a page throws. Receives `error` and `reset` |
| `notFound` | Lazy page for unknown URLs |
| `titleTemplate` | `%s` is replaced with the route title |
| `defaultTitle` | Used when a route has no title |

`defineRoutes` throws at startup if two routes share a path.

## Params

Segments that start with `:` reach the page as `props.params`:

```tsx
import type { PageProps } from "@thunderts/core/client";

export default function UserPage({ params }: PageProps<{ id: string }>) {
  return <h1>User {params.id}</h1>;
}
```

## Navigation

Plain `<a href="/users">` links navigate on the client without a reload. To navigate from code, use `useLocation`:

```ts
import { useLocation } from "@thunderts/core/client";

const { path, route } = useLocation();
route("/users/1");
```
