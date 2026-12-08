import { createContext } from "preact";
import { useContext, useMemo } from "preact/hooks";
import { useLocation, useRoute } from "preact-iso";

/** What the app shell shares with links, forms and router hooks. */
export interface ThunderContextValue {
  /** Load the page chunk behind a URL so navigating to it is instant. */
  prefetch: (href: string) => void;
  /** Remount the current page so its data hooks fetch again. */
  refresh: () => void;
}

export const ThunderContext = createContext<ThunderContextValue>({
  prefetch: () => undefined,
  refresh: () => undefined,
});

/* ---------- scroll control ---------- */

let skipScroll = false;

/** The next navigation keeps the scroll position (`scroll: false`). */
export function keepScrollOnce(): void {
  skipScroll = true;
}

/** Read and clear the `scroll: false` flag. */
export function takeKeepScroll(): boolean {
  const value = skipScroll;
  skipScroll = false;
  return value;
}

/* ---------- hooks ---------- */

export interface NavigateOptions {
  /** Scroll to the top after navigating. Default `true`. */
  scroll?: boolean;
}

export interface AppRouter {
  /** Navigate to `href` and add a history entry. */
  push: (href: string, options?: NavigateOptions) => void;
  /** Navigate to `href` and replace the current history entry. */
  replace: (href: string, options?: NavigateOptions) => void;
  back: () => void;
  forward: () => void;
  /** Remount the current page, so `useApi` calls fetch fresh data. Layout state is kept. */
  refresh: () => void;
  /** Load the page chunk for `href` ahead of time. */
  prefetch: (href: string) => void;
}

/**
 * Navigate from code, like Next.js `useRouter` from `next/navigation`.
 *
 * ```tsx
 * const router = useRouter();
 * router.push("/users/1");
 * ```
 */
export function useRouter(): AppRouter {
  const location = useLocation();
  const thunder = useContext(ThunderContext);
  return useMemo<AppRouter>(() => {
    const go = (href: string, replace: boolean, options?: NavigateOptions) => {
      if (options?.scroll === false) keepScrollOnce();
      location.route(href, replace);
    };
    return {
      push: (href, options) => go(href, false, options),
      replace: (href, options) => go(href, true, options),
      back: () => history.back(),
      forward: () => history.forward(),
      refresh: thunder.refresh,
      prefetch: thunder.prefetch,
    };
  }, [location, thunder]);
}

/** Current pathname without the query string, e.g. `/users/1`. */
export function usePathname(): string {
  return useLocation().path;
}

/** Read-only query string of the current URL. */
export function useSearchParams(): URLSearchParams {
  const { url } = useLocation();
  return useMemo(() => new URLSearchParams(url.split("?")[1] ?? ""), [url]);
}

/** Dynamic segments of the current route: `/users/:id` gives `{ id }`. */
export function useParams<T extends Record<string, string> = Record<string, string>>(): T {
  return useRoute().params as T;
}

/* ---------- redirect() and notFound() ---------- */

const REDIRECT = Symbol.for("thunderts.redirect");
const NOT_FOUND = Symbol.for("thunderts.notFound");

export class RedirectError extends Error {
  readonly [REDIRECT] = true;
  constructor(
    readonly url: string,
    readonly replace: boolean,
  ) {
    super(`Redirect to ${url}`);
    this.name = "RedirectError";
  }
}

export class NotFoundError extends Error {
  readonly [NOT_FOUND] = true;
  constructor() {
    super("Not found");
    this.name = "NotFoundError";
  }
}

export type RedirectType = "replace" | "push";

/**
 * Stop rendering the page and go to another URL. Call it while rendering, not in event
 * handlers: use `useRouter().push()` there.
 *
 * ```tsx
 * if (!session) redirect("/login");
 * ```
 */
export function redirect(url: string, type: RedirectType = "replace"): never {
  throw new RedirectError(url, type === "replace");
}

/** Stop rendering the page and show the `notFound` page from `routes.ts`. */
export function notFound(): never {
  throw new NotFoundError();
}

export function isRedirectError(error: unknown): error is RedirectError {
  return typeof error === "object" && error !== null && REDIRECT in error;
}

export function isNotFoundError(error: unknown): error is NotFoundError {
  return typeof error === "object" && error !== null && NOT_FOUND in error;
}
