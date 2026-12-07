import type { ComponentChildren, ComponentType } from "preact";
import { render } from "preact";
import { useEffect, useErrorBoundary } from "preact/hooks";
import { ErrorBoundary, LocationProvider, Route, Router, lazy, useLocation } from "preact-iso";

type Loader<P = any> = () => Promise<{ default: ComponentType<P> }>;

export interface PageProps<Params extends Record<string, string> = Record<string, string>> {
  params: Params;
  path: string;
  query: Record<string, string>;
}

export interface RouteDef {
  /** URL pattern: `/`, `/users/:id`, `/docs/:slug*`. */
  path: string;
  /** Lazy page import. Each page becomes its own chunk. */
  page: Loader<PageProps<any>>;
  /** Document title for this route. */
  title?: string;
}

export interface RoutesConfig {
  /** Wraps every page (nav, footer...). Imported eagerly so it never flashes. */
  layout?: ComponentType<{ children: ComponentChildren }>;
  routes: RouteDef[];
  /** Page for unknown URLs. */
  notFound?: Loader<PageProps>;
  /** Shown when a page throws. */
  error?: ComponentType<{ error: unknown; reset: () => void }>;
  /** `%s` is replaced with the route title. Default `"%s"`. */
  titleTemplate?: string;
  defaultTitle?: string;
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

function TitleSync({ config }: { config: RoutesConfig }) {
  const { path } = useLocation();
  useEffect(() => {
    const match = config.routes.find((r) => matches(r.path, path));
    const template = config.titleTemplate ?? "%s";
    const title = match?.title;
    document.title = title ? template.replace("%s", title) : (config.defaultTitle ?? document.title);
  }, [path, config]);
  return null;
}

/** Build the app component from a routes config. */
export function createRouter(config: RoutesConfig): ComponentType {
  const pages = config.routes.map((r) => ({ path: r.path, Page: lazy(r.page) }));
  const NotFound = config.notFound ? lazy(config.notFound) : DefaultNotFound;
  const Layout = config.layout ?? Fragment;
  const ErrorView = config.error;

  return function ThunderApp() {
    return (
      <LocationProvider>
        <TitleSync config={config} />
        <ErrorBoundary onError={(e) => console.error("[thunderts]", e)}>
          <Layout>
            <PageBoundary fallback={ErrorView}>
              <Router>
                {[
                  ...pages.map(({ path, Page }) => <Route key={path} path={path} component={Page} />),
                  <Route key="__404" default component={NotFound} />,
                ]}
              </Router>
            </PageBoundary>
          </Layout>
        </ErrorBoundary>
      </LocationProvider>
    );
  };
}

/** Mount the app: `createApp(routes)`. */
export function createApp(config: RoutesConfig, selector = "#app"): void {
  const root = document.querySelector(selector);
  if (!root) throw new Error(`[thunderts] Mount element "${selector}" not found`);
  const App = createRouter(config);
  render(<App />, root);
}

function PageBoundary({
  fallback: Fallback,
  children,
}: {
  fallback?: RoutesConfig["error"];
  children: ComponentChildren;
}) {
  const [error, reset] = useErrorBoundary((e: unknown) => console.error("[thunderts]", e)) as [
    unknown,
    () => void,
  ];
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

/** Same matching rules as preact-iso, used only for titles. */
function matches(pattern: string, path: string): boolean {
  const p = pattern.split("/").filter(Boolean);
  const u = path.split("?")[0].split("/").filter(Boolean);
  for (let i = 0; i < Math.max(p.length, u.length); i++) {
    const seg = p[i];
    if (seg === undefined) return false;
    if (seg.startsWith(":")) {
      if (/[*+]$/.test(seg)) return true;
      if (u[i] === undefined) return seg.endsWith("?");
      continue;
    }
    if (seg !== u[i]) return false;
  }
  return true;
}
