# Essentials

ThunderTS includes the building blocks Next.js apps use every day: `Link`, `ThunderImage`, `Script`, `Form`, router hooks, `redirect()`, `notFound()` and page metadata. You do not import them. Preact hooks and the `@thunderts/ui` components need no imports either.

## No imports

```tsx
// apps/web/src/pages/users/[id].tsx: no import lines for hooks, components or types
import { useApi } from "@/lib/api";

export default function UserPage({ params }: PageProps<{ id: string }>) {
  const [tab, setTab] = useState("posts");
  const { data: user, error } = useApi("GET /users/:id", { params });
  useMetadata({ title: user?.name });

  if (error instanceof ApiError && error.status === 404) notFound();
  return (
    <Card>
      <Link href="/users">All users</Link>
      <ThunderImage src="/avatar.png" alt="" width={64} height={64} />
    </Card>
  );
}
```

The `thunder()` Vite plugin adds the missing `import` lines when it compiles a file. Jest adds the same imports when `jest.config.js` uses `preset({ autoImport: true })`.

| Source | Available without importing |
| --- | --- |
| `preact/hooks` | `useState`, `useEffect`, `useLayoutEffect`, `useMemo`, `useCallback`, `useRef`, `useReducer`, `useContext`, `useId`, `useErrorBoundary`, `useImperativeHandle`, `useDebugValue` |
| `preact` | `createContext`, `createRef`, `cloneElement`, `toChildArray`, `Fragment`. Types: `ComponentChildren`, `ComponentType`, `FunctionComponent`, `VNode`, `Ref`, `RefObject`, `TargetedEvent` |
| `@thunderts/core/client` | `Link`, `ThunderImage`, `Script`, `Form`, `useRouter`, `usePathname`, `useSearchParams`, `useParams`, `useLocation`, `useRoute`, `useMetadata`, `redirect`, `notFound`, `ApiError`, `createApi`, `defineRoutes`, `createApp`. Types: `PageProps`, `Metadata`, `LinkProps`, `ThunderImageProps`, `ImageLoader`, `ScriptProps`, `FormProps`, `AppRouter` |
| `@thunderts/ui` | `Alert`, `Backdrop`, `Watermark`, `Badge`, `Button`, `buttonClass`, `IconButton`, `Card`, `CardText`, `CardTitle`, `Input`, `Spinner`, `cx` |

Rules:

- A name the file declares or imports itself always wins. `import { Link } from "./my-link"` turns the auto-import off for that file.
- Your own modules are imported as usual. The `@/` alias points at `src/`, so `@/lib/api` works from any folder.
- Types come from `thunder-env.d.ts` in the app root. The plugin rewrites it when the dev server or a build starts. Commit it, so `pnpm typecheck` works on a fresh clone.
- Any package can join: add `"thunderts": { "autoImport": { "imports": [...], "types": [...] } }` to its `package.json`, then list the package in the app's dependencies. That is how `@thunderts/ui` does it.
- Turn the feature off with `thunder({ autoImport: false })`.

## Link

Client-side navigation with prefetching, like `next/link`.

```tsx
<Link href="/users/1">Ada</Link>
<Link href={{ pathname: "/search", query: { q: "ada" } }}>Search</Link>
<Link href="/settings" replace scroll={false}>Settings</Link>
```

| Prop | Default | Effect |
| --- | --- | --- |
| `href` | | A string, or `{ pathname, query, hash }` |
| `replace` | `false` | Replace the current history entry instead of adding one |
| `scroll` | `true` | Scroll to the top after navigating (`#hash` URLs scroll to the element) |
| `prefetch` | `true` | Load the target page's chunk when the link scrolls into view and on hover, focus or touch |
| `onNavigate` | | Runs before a client-side navigation. `e.preventDefault()` cancels it |

Every other prop goes to the `<a>`. Plain `<a href>` tags still navigate client-side, without prefetching. Back and forward keep the browser's scroll position.

## ThunderImage

Image defaults from `next/image`. The name is `ThunderImage` because `Image` is a browser global.

```tsx
import hero from "@/assets/hero.jpg";

<ThunderImage src={hero} alt="Dashboard" width={1200} height={630} preload />

<div class="relative h-64">
  <ThunderImage src="/cover.jpg" alt="" fill sizes="100vw" class="object-cover" />
</div>
```

| Prop | Effect |
| --- | --- |
| `src`, `alt` | Required. `alt=""` marks a decorative image |
| `width`, `height` | Intrinsic size. Reserves space so the layout does not shift. Required unless `fill` |
| `fill` | Absolutely fills the parent, which needs `position: relative` |
| `sizes` | Rendered width per breakpoint, used with `srcset` |
| `preload` | For the LCP image: `loading="eager"` and `fetchpriority="high"`. Replaces Next.js's old `priority` |
| `loading` | `"lazy"` by default |
| `placeholder` | `"blur"` with `blurDataURL` shows a blurred preview until the image loads. A `data:` URL is shown as is |
| `loader`, `quality` | `({ src, width, quality }) => url` for an image CDN. Turns on `srcset`: `1x`/`2x` with `width`, or widths 640 to 3840 with `sizes` or `fill`. `quality` defaults to 75 |
| `unoptimized` | Skip the loader |

Images always get `decoding="async"`. ThunderTS has no image server, so without a `loader` the browser downloads `src` at its original size. Resize images at build time, or point `loader` at a CDN:

```ts
const cdn: ImageLoader = ({ src, width, quality }) => `https://cdn.example.com${src}?w=${width}&q=${quality}`;
```

## Script

Loads a third-party script once, however many components render it.

```tsx
<Script src="https://example.com/widget.js" strategy="lazyOnload" onReady={() => window.widget.init()} />
<Script id="consent">{`window.dataLayer = window.dataLayer || [];`}</Script>
```

| Prop | Effect |
| --- | --- |
| `strategy` | `afterInteractive` (default): after the component mounts. `lazyOnload`: when the browser is idle after the page loads. `beforeInteractive`: as early as possible, in `<head>` |
| `onLoad` | Once, after the script first loads |
| `onReady` | After it loads, and again on every later mount |
| `onError` | When it fails to load |
| `id` | Needed for inline scripts. Scripts with the same `id` or `src` load once |

The app renders in the browser, so `beforeInteractive` cannot run before the app starts. Put scripts that must run first in `index.html`.

## Form

```tsx
// GET-style search: navigates to /search?q=...
<Form action="/search">
  <input name="q" />
</Form>

// Function action, like a React form action
<Form action={async (data) => { await api("POST /users", { body: Object.fromEntries(data) as never }); }}>
```

With a URL `action`, the fields become the query string and the target page's chunk is prefetched. `replace`, `scroll` and `prefetch` work like they do on `Link`. With a function `action`, the form resets after the function resolves. Files are left out of query strings.

## Router hooks

```tsx
const router = useRouter();
router.push("/users/1");
router.replace("/login", { scroll: false });
router.back();
router.forward();
router.prefetch("/users");
router.refresh(); // remount the page, so its useApi calls fetch again. Layout state is kept

const pathname = usePathname();            // "/users/1"
const searchParams = useSearchParams();    // URLSearchParams, read-only
const { id } = useParams<{ id: string }>();
```

`useLocation()` and `useRoute()` from preact-iso are still available.

## redirect() and notFound()

Call them while a page renders, outside `try/catch`:

```tsx
export default function Dashboard() {
  const { data: session, loading } = useApi("GET /session");
  if (!loading && !session) redirect("/login");
  ...
}
```

- `redirect(url, type = "replace")` leaves the page. Pass `"push"` to add a history entry.
- `notFound()` renders the `notFound` page from `routes.ts` and sets `robots: noindex`.

They do not work in event handlers. Use `useRouter().push()` there. Server endpoints keep their own `notFound()` from `@thunderts/core/server`, which sends a 404 response.

## Metadata

Export `metadata` from a page, like a Next.js page:

```tsx
export const metadata: Metadata = {
  title: "Pricing",
  description: "Plans for every team",
  openGraph: { images: "/og/pricing.png" },
};

export default function Pricing() { ... }
```

Set it from loaded data with `useMetadata`, the client-side version of `generateMetadata`:

```tsx
const { data: user } = useApi("GET /users/:id", { params });
useMetadata({ title: user?.name, description: user?.email });
```

Precedence, lowest first: `metadata` in `routes.ts`, a route's `metadata` and `title`, the page's `export const metadata`, then `useMetadata`.

| Field | Output |
| --- | --- |
| `title` | `document.title`, through `titleTemplate`. `{ absolute: "..." }` skips the template |
| `description`, `keywords`, `authors`, `themeColor` | `<meta name=...>` |
| `robots` | A string, or `{ index, follow }` |
| `canonical` | `<link rel="canonical">` |
| `openGraph` | `og:title`, `og:description`, `og:url`, `og:site_name`, `og:image`, `og:type`, `og:locale` |
| `twitter` | `twitter:card`, `twitter:title`, `twitter:description`, `twitter:site`, `twitter:creator`, `twitter:image` |

Tags in `index.html` are updated in place and restored when a page stops setting them.

`vite build` also writes these tags into each prerendered page, so crawlers and link previews see them without running JavaScript. See below.

## SEO: prerendering

`vite build` renders every route to static HTML, like static pages in Next.js. Each page gets its own file with real content and its title, description, canonical link and Open Graph tags in `<head>`. In the browser, Preact hydrates that HTML instead of rendering it again.

```
dist/index.html              /
dist/users/index.html        /users
dist/docs/routing/index.html /docs/routing   (from generateStaticParams)
dist/200.html                plain app shell, for URLs that were not prerendered
dist/404.html                the notFound page
dist/sitemap.xml             every prerendered URL (needs siteUrl)
dist/robots.txt              unless public/robots.txt exists
```

Routes without params are prerendered automatically. For dynamic routes, list the params, like `generateStaticParams` in Next.js:

```ts
{
  path: "/docs/:slug",
  page: () => import("./pages/doc"),
  generateStaticParams: () => pages.map((p) => ({ slug: p.slug })),
},
```

Set the public URL so canonical links, `og:url` and the sitemap use absolute URLs:

```ts
thunder({ siteUrl: "https://docs.example.com" })
```

Or set `THUNDER_SITE_URL` at build time. On Vercel, the production URL is used when neither is set.

| Option | Effect |
| --- | --- |
| `prerender: false` | Turn prerendering off: a plain single-page app |
| `prerender: { paths: ["/about"] }` | Render extra paths |
| `prerender: { routes: "src/app-routes.ts" }` | Another routes file. Default `src/routes.ts` |
| `{ prerender: false }` on a route | Skip that route |

Prerendering runs no effects, so data loaded with `useApi` shows its loading state in the static HTML and loads in the browser. Content that search engines must see should come from imports, like the docs' Markdown, not from API calls.

`pnpm start` serves `dist/<path>/index.html` when it exists and `200.html` for every other app URL.

## Static files: public/

Files in `apps/web/public` are served at the site root and copied into `dist` as they are, like the `public` folder in Next.js:

```
apps/web/public/favicon.svg   → /favicon.svg
apps/web/public/images/hero.jpg → /images/hero.jpg
```

```tsx
<ThunderImage src="/images/hero.jpg" alt="Hero" width={1200} height={630} preload />
```

Use `public` for files with fixed names, such as favicons, `robots.txt` and Open Graph images. Images imported from `src` (`import hero from "@/assets/hero.jpg"`) get hashed names and long caching instead.

## Environment variables

Variables that start with `THUNDER_PUBLIC_` (or Vite's `VITE_`) reach browser code through `import.meta.env`, like `NEXT_PUBLIC_` in Next.js:

```ts
const key = import.meta.env.THUNDER_PUBLIC_MAPS_KEY;
```

Other variables stay on the server.
