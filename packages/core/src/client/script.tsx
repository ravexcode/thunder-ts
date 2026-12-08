import { useEffect, useRef } from "preact/hooks";

export type ScriptStrategy = "beforeInteractive" | "afterInteractive" | "lazyOnload";

export interface ScriptProps {
  /** External script URL. Leave it out for an inline script in `children`. */
  src?: string;
  /** Needed for inline scripts. Scripts with the same `id` or `src` load once. */
  id?: string;
  /**
   * `afterInteractive` (default): load once the page is mounted.
   * `lazyOnload`: load when the browser is idle.
   * `beforeInteractive`: load as early as possible. In a client-rendered app this
   * is the first effect; put scripts that must run before the app in `index.html`.
   */
  strategy?: ScriptStrategy;
  /** Runs once, after the script first loads. */
  onLoad?: () => void;
  /** Runs after the script loads and again every time the component mounts. */
  onReady?: () => void;
  onError?: (error: unknown) => void;
  /** Inline code. */
  children?: string;
  type?: string;
  async?: boolean;
  defer?: boolean;
  nonce?: string;
  integrity?: string;
  crossOrigin?: "anonymous" | "use-credentials";
  referrerPolicy?: string;
  /** Extra attributes, such as `data-*`. */
  attributes?: Record<string, string>;
}

const scripts = new Map<string, Promise<void>>();

/** Forget loaded scripts. For tests. */
export function resetScripts(): void {
  scripts.clear();
}

function whenIdle(run: () => void): void {
  const idle = () => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run);
    else setTimeout(run, 1);
  };
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

function inject(props: ScriptProps): Promise<void> {
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    if (props.id) el.id = props.id;
    if (props.type) el.type = props.type;
    if (props.nonce) el.nonce = props.nonce;
    if (props.integrity) el.integrity = props.integrity;
    if (props.crossOrigin) el.crossOrigin = props.crossOrigin;
    if (props.referrerPolicy) el.referrerPolicy = props.referrerPolicy;
    if (props.defer) el.defer = true;
    el.async = props.async ?? true;
    for (const [key, value] of Object.entries(props.attributes ?? {})) el.setAttribute(key, value);
    el.dataset.thunderScript = props.strategy ?? "afterInteractive";

    if (props.src) {
      el.addEventListener("load", () => resolve(), { once: true });
      el.addEventListener("error", () => reject(new Error(`[thunderts] Failed to load script ${props.src}`)), {
        once: true,
      });
      el.src = props.src;
      (props.strategy === "beforeInteractive" ? document.head : document.body).appendChild(el);
    } else {
      el.textContent = props.children ?? "";
      document.body.appendChild(el);
      resolve();
    }
  });
}

/**
 * Load a third-party script once, like `next/script`.
 *
 * ```tsx
 * <Script src="https://example.com/widget.js" strategy="lazyOnload" onReady={() => widget.init()} />
 * <Script id="hello">{`console.log("hi")`}</Script>
 * ```
 */
export function Script(props: ScriptProps) {
  const latest = useRef(props);
  latest.current = props;
  const key = props.id ?? props.src;

  useEffect(() => {
    if (!key) {
      console.warn("[thunderts] <Script> needs a src or an id.");
      return;
    }
    let active = true;
    const start = () => {
      let loading = scripts.get(key);
      const first = !loading;
      if (!loading) {
        loading = inject(latest.current);
        scripts.set(key, loading);
      }
      loading.then(
        () => {
          if (first) latest.current.onLoad?.();
          if (active) latest.current.onReady?.();
        },
        (error: unknown) => {
          if (first) scripts.delete(key);
          if (active) latest.current.onError?.(error);
        },
      );
    };
    if (props.strategy === "lazyOnload" && !scripts.has(key)) whenIdle(start);
    else start();
    return () => {
      active = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
