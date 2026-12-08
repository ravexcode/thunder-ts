import type { ComponentChildren, ComponentType } from "preact";
import { hydrate, render } from "preact";
import { useEffect, useErrorBoundary, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { ErrorBoundary, LocationProvider, Route, Router, lazy, useLocation } from "preact-iso";
import {
  type Metadata,
  STATIC_PRIORITY,
  configureMetadata,
  useMetadataLayer,
} from "./metadata.js";
import {
  ThunderContext,
  type ThunderContextValue,
  isNotFoundError,
  isRedirectError,
  takeKeepScroll,
} from "./navigation.js";

interface PageModule<P> { default: ComponentType<P>; metadata?: Metadata }
type Loader<P = any> = () => Promise<PageModule<P>>;

export interface PageProps<Params extends Record<string, string> = Record<string, string>> {
  params: Params;
  path: string;
  query: Record<string, string>;
}

export interface RouteDef {
  /** URL pattern: `/`, `/users/:id`, `/docs/:slug*`. */
  path: string;
  /** Lazy page import. Each page becomes its own chunk. The module may export `metadata`. */
  page: Loader<PageProps<any>>;
  /** Document title for this route. Shorthand for `metadata: { title }`. */
  title?: string;
  /** Metadata for this route. The page's own `export const metadata` wins over it. */
  metadata?: Metadata;
  /**
   * Params of a dynamic route to prerender at build time, like Next.js `generateStaticParams`.
   * `/docs/:slug` with `() => [{ slug: "intro" }]` writes `/docs/intro/index.html`.
   */
  generateStaticParams?: () => Record<string, string>[] | Promise<Record<string, string>[]>;
  /** `false` skips this route when prerendering. Default `true` for routes without params. */
  prerender?: boolean;
}

export interface RoutesConfig {
  /** Wraps every page (nav, footer...). Imported eagerly so it never flashes. */
  layout?: ComponentType<{ children: ComponentChildren }>;
  routes: RouteDef[];
  /** Page for unknown URLs and for `notFound()`. */
  notFound?: Loader<PageProps>;
  /** Shown when a page throws. */
  error?: ComponentType<{ error: unknown; reset: () => void }>;
  /** `%s` is replaced with the route title. Default `"%s"`. */
  titleTemplate?: string;
  defaultTitle?: string;
  /** Metadata for every page, e.g. `openGraph.siteName`. */
  metadata?: Metadata;
}

/**
 * Declare the frontend's routes in `routes.ts`.
 *
 * ```ts
 * export default defineRoutes({
 *   layout: RootLayout,
 *   routes: [
 *     { path: "/", page: () => import("./pages/home"), title: "Home" },
 *     { path: "/users/:id", page: () => import("./pages/users/[id]") },
 *   ],
 * });
 * ```
 */
export function defineRoutes<const T extends RoutesConfig>(config: T): T {
  const seen = new Set<string>();
  for (const route of config.routes) {
    if (seen.has(route.path)) throw new Error(`[thunderts] Duplicate route "${route.path}"`);
    seen.add(route.path);
  }
  return config;
}

/** Wrap a page loader so the page's metadata is applied while it is mounted. */
function withMetadata(load: Loader, base: Metadata): () => Promise<ComponentType<any>> {
  return async () => {
    const mod = await load();
    const Page = mod.default;
    const metadata = { ...base, ...mod.metadata };
    function ThunderPage(props: any) {
      useMetadataLayer(metadata, STATIC_PRIORITY);
      return <Page {...props} />;
    }
    ThunderPage.displayName = `ThunderPage(${Page.displayName ?? Page.name ?? "Page"})`;
    return ThunderPage;
  };
}

/** Scroll to the top, or to `#hash`, after each navigation. Back and forward keep the browser's position. */
function ScrollManager() {
  const { url } = useLocation();
  const popped = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    const onPop = () => (popped.current = true);
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const keep = takeKeepScroll();
    if (first.current || popped.current || keep) {
      first.current = false;
      popped.current = false;
      return;
    }
    const hash = location.hash.slice(1);
    const target = hash ? document.getElementById(decodeURIComponent(hash)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [url]);

  return null;
}

/** Build the app component from a routes config. */
export function createRouter(config: RoutesConfig): ComponentType {
  configureMetadata({ titleTemplate: config.titleTemplate, defaultTitle: config.defaultTitle });
  const base = config.metadata ?? {};

  const pages = config.routes.map((r) => {
    const metadata = { ...base, ...(r.title ? { title: r.title } : {}), ...r.metadata };
    return { def: r, Page: lazy(withMetadata(r.page, metadata)) };
  });
  const NotFound = lazy(
    withMetadata(config.notFound ?? (() => Promise.resolve({ default: DefaultNotFound })), {
      ...base,
      robots: "noindex",
    }),
  );
  const Layout = config.layout ?? Fragment;
  const ErrorView = config.error;

  const prefetch = (href: string) => {
    if (typeof location === "undefined") return;
    let path: string;
    try {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      path = url.pathname;
    } catch {
      return;
    }
    const match = pages.find(({ def }) => matchPath(def.path, path));
    void (match ? match.Page.preload() : undefined)?.catch(() => undefined);
  };

  return function ThunderApp() {
    return (
      <LocationProvider>
        <ThunderProvider prefetch={prefetch}>
          <ScrollManager />
          <ErrorBoundary onError={(e) => console.error("[thunderts]", e)}>
            <Layout>
              <PageBoundary fallback={ErrorView} notFound={NotFound}>
                <Refreshable>
                  <Router>
                    {[
                      ...pages.map(({ def, Page }) => <Route key={def.path} path={def.path} component={Page} />),
                      <Route key="__404" default component={NotFound} />,
                    ]}
                  </Router>
                </Refreshable>
              </PageBoundary>
            </Layout>
          </ErrorBoundary>
        </ThunderProvider>
      </LocationProvider>
    );
  };
}

let refreshPage: () => void = () => undefined;

function ThunderProvider({ prefetch, children }: { prefetch: (href: string) => void; children: ComponentChildren }) {
  const context = useMemo<ThunderContextValue>(() => ({ prefetch, refresh: () => refreshPage() }), [prefetch]);
  return <ThunderContext.Provider value={context}>{children}</ThunderContext.Provider>;
}

/** Renders nothing for one commit on `refresh()`, so the page below mounts again. */
function Refreshable({ children }: { children: ComponentChildren }) {
  const [hidden, setHidden] = useState(false);
  refreshPage = () => setHidden(true);
  useLayoutEffect(() => {
    if (hidden) setHidden(false);
  }, [hidden]);
  return hidden ? null : <>{children}</>;
}

/** Mount the app: `createApp(routes)`. */
export function createApp(config: RoutesConfig, selector = "#app"): void {
  const root = document.querySelector(selector);
  if (!root) throw new Error(`[thunderts] Mount element "${selector}" not found`);
  const App = createRouter(config);
  // Prerendered pages end with preact-iso's isodata marker: reuse their HTML.
  if (root.querySelector('script[type="isodata"]')) hydrate(<App />, root);
  else render(<App />, root);
}

function PageBoundary({
  fallback: Fallback,
  notFound: NotFound,
  children,
}: {
  fallback?: RoutesConfig["error"];
  notFound: ComponentType<any>;
  children: ComponentChildren;
}) {
  const { url, path, query, route } = useLocation();
  const [error, reset] = useErrorBoundary((e: unknown) => {
    if (!isRedirectError(e) && !isNotFoundError(e)) console.error("[thunderts]", e);
  }) as [unknown, () => void];

  // Leaving the URL that failed clears the error.
  const failedAt = useRef<string>(undefined);
  if (!error) failedAt.current = undefined;
  else failedAt.current ??= url;
  useEffect(() => {
    if (error && failedAt.current !== url) {
      failedAt.current = undefined;
      reset();
    }
  }, [url, error, reset]);

  useEffect(() => {
    if (isRedirectError(error)) route(error.url, error.replace);
  }, [error, route]);

  if (isRedirectError(error)) return null;
  if (isNotFoundError(error)) return <NotFound path={path} query={query} params={{}} />;
  if (error) {
    return Fallback ? <Fallback error={error} reset={reset} /> : <p>Something went wrong.</p>;
  }
  return <>{children}</>;
}

function Fragment({ children }: { children: ComponentChildren }) {
  return <>{children}</>;
}

function DefaultNotFound() {
  return <p>404: page not found</p>;
}

/** Same matching rules as preact-iso. */
export function matchPath(pattern: string, path: string): boolean {
  const p = pattern.split("/").filter(Boolean);
  const u = path.split("?")[0].split("/").filter(Boolean);
  for (let i = 0; i < Math.max(p.length, u.length); i++) {
    const seg = p[i];
    if (seg === undefined) return false;
    if (seg.startsWith(":")) {
      if (/[*+]$/.test(seg)) return seg.endsWith("*") || u[i] !== undefined;
      if (u[i] === undefined) return seg.endsWith("?");
      continue;
    }
    if (seg !== u[i]) return false;
  }
  return true;
}
