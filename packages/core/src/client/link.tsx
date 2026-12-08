import type { AnchorHTMLAttributes, TargetedMouseEvent } from "preact";
import { useContext, useEffect, useRef } from "preact/hooks";
import { useLocation } from "preact-iso";
import { ThunderContext, keepScrollOnce } from "./navigation.js";

export type Url = string | { pathname: string; query?: Record<string, string | number | boolean | undefined>; hash?: string };

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: Url;
  /** Replace the current history entry instead of adding one. Default `false`. */
  replace?: boolean;
  /** Scroll to the top after navigating. Default `true`. */
  scroll?: boolean;
  /**
   * Load the target page's chunk ahead of time: when the link scrolls into view and on
   * hover or focus. Default `true`. `false` turns it off.
   */
  prefetch?: boolean;
  /** Runs before a client-side navigation. Call `e.preventDefault()` to cancel it. */
  onNavigate?: (e: { preventDefault: () => void }) => void;
}

/** Turn a `Url` object into an href string. */
export function formatUrl(url: Url): string {
  if (typeof url === "string") return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(url.query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const search = params.toString();
  const hash = url.hash ? (url.hash.startsWith("#") ? url.hash : `#${url.hash}`) : "";
  return `${url.pathname}${search ? `?${search}` : ""}${hash}`;
}

function isInternal(href: string): boolean {
  if (typeof location === "undefined") return href.startsWith("/");
  try {
    return new URL(href, location.href).origin === location.origin;
  } catch {
    return false;
  }
}

/**
 * Client-side link, like `next/link`. It prefetches the target page and supports
 * `replace` and `scroll`. Plain `<a>` tags navigate client-side too, without these extras.
 *
 * ```tsx
 * <Link href="/users/1">Ada</Link>
 * <Link href={{ pathname: "/search", query: { q } }} replace scroll={false}>Search</Link>
 * ```
 */
export function Link({ href, replace, scroll, prefetch = true, onNavigate, onClick, ...rest }: LinkProps) {
  const url = formatUrl(href);
  const { route } = useLocation();
  const { prefetch: load } = useContext(ThunderContext);
  const ref = useRef<HTMLAnchorElement>(null);
  const internal = isInternal(url);
  const shouldPrefetch = prefetch && internal;

  useEffect(() => {
    const el = ref.current;
    if (!shouldPrefetch || !el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        load(url);
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldPrefetch, url, load]);

  const warm = shouldPrefetch ? () => load(url) : undefined;

  function handleClick(e: TargetedMouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || !internal) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (rest.target && rest.target !== "_self") return;
    if (rest.download !== undefined && rest.download !== false) return;

    let cancelled = false;
    onNavigate?.({ preventDefault: () => (cancelled = true) });
    if (cancelled) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // Plain pushes are left to the router's own link handling.
    if (!replace && scroll !== false) return;

    e.preventDefault();
    e.stopPropagation();
    if (scroll === false) keepScrollOnce();
    route(url, replace);
  }

  return (
    <a
      // TypeScript 7 cannot spread the Omit<> of preact's union anchor props; the ESLint checker can.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
      {...(rest as Record<string, unknown>)}
      ref={ref}
      href={url}
      onClick={handleClick}
      onMouseEnter={(e) => {
        warm?.();
        rest.onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm?.();
        rest.onFocus?.(e);
      }}
      onTouchStart={(e) => {
        warm?.();
        rest.onTouchStart?.(e);
      }}
    />
  );
}
