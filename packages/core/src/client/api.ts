import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import type {
  BodyOf,
  EndpointKey,
  PathOf,
  PathParams,
  QueryOf,
  ResponseOf,
} from "../shared/types.js";

type IsEmpty<T> = keyof T extends never ? true : false;

/** Options required to call endpoint `K`: params only if the path has `:params`, body only if validated. */
export type CallOptions<E, K extends keyof E> = (IsEmpty<PathParams<PathOf<K>>> extends true
  ? { params?: undefined }
  : { params: PathParams<PathOf<K>> }) &
  ([BodyOf<E[K]>] extends [never] ? { body?: unknown } : { body: BodyOf<E[K]> }) &
  ([QueryOf<E[K]>] extends [never]
    ? { query?: Record<string, string | number | boolean | undefined> }
    : { query: QueryOf<E[K]> }) & {
    headers?: Record<string, string>;
    signal?: AbortSignal;
  };

type CallArgs<E, K extends keyof E> = {} extends CallOptions<E, K>
  ? [options?: CallOptions<E, K>]
  : [options: CallOptions<E, K>];

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly data: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  /** Default `/api`. In dev, Vite proxies it to the backend. */
  baseUrl?: string;
  headers?: () => Record<string, string>;
  fetch?: typeof fetch;
}

export interface QueryState<T> {
  data: T | undefined;
  error: ApiError | Error | undefined;
  loading: boolean;
  refetch: () => Promise<void>;
}

/**
 * Typed client for the endpoints declared in `api/endpoints.ts`.
 *
 * ```ts
 * import type { Endpoints } from "@thunderts/api";
 * export const { api, useApi } = createApi<Endpoints>();
 * const user = await api("GET /users/:id", { params: { id: "1" } });
 * ```
 */
export function createApi<E>(options: ApiClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? "/api").replace(/\/+$/, "");
  // Looked up on each call, so fetch can be mocked or polyfilled after the client is created.
  const doFetch: typeof fetch = (input, init) => (options.fetch ?? globalThis.fetch)(input, init);

  async function api<K extends keyof E & EndpointKey>(
    key: K,
    ...[opts]: CallArgs<E, K>
  ): Promise<ResponseOf<E[K]>> {
    const o = (opts ?? {}) as {
      params?: Record<string, string>;
      body?: unknown;
      query?: Record<string, string | number | boolean | undefined>;
      headers?: Record<string, string>;
      signal?: AbortSignal;
    };
    const space = key.indexOf(" ");
    const method = key.slice(0, space);
    let path = key.slice(space + 1);
    for (const [name, value] of Object.entries(o.params ?? {})) {
      path = path.replace(new RegExp(`:${name}(?=/|$)`), encodeURIComponent(value));
    }
    const qs = new URLSearchParams();
    for (const [name, value] of Object.entries(o.query ?? {})) {
      if (value !== undefined) qs.set(name, String(value));
    }
    const url = `${baseUrl}${path}${qs.size ? `?${qs}` : ""}`;
    const hasBody = o.body !== undefined;

    const res = await doFetch(url, {
      method,
      signal: o.signal,
      headers: {
        ...(hasBody ? { "content-type": "application/json" } : {}),
        ...options.headers?.(),
        ...o.headers,
      },
      body: hasBody ? JSON.stringify(o.body) : undefined,
    });

    const text = await res.text();
    const data = text ? safeJson(text) : undefined;
    if (!res.ok) {
      const message =
        (data as { error?: string } | undefined)?.error ?? `${method} ${path} failed (${res.status})`;
      throw new ApiError(res.status, message, data);
    }
    return data as ResponseOf<E[K]>;
  }

  /** Fetch on mount and whenever the options change. */
  function useApi<K extends keyof E & EndpointKey>(
    key: K,
    ...args: CallArgs<E, K>
  ): QueryState<ResponseOf<E[K]>> {
    const [state, setState] = useState<Omit<QueryState<ResponseOf<E[K]>>, "refetch">>({
      data: undefined,
      error: undefined,
      loading: true,
    });
    const argsRef = useRef(args);
    argsRef.current = args;
    const depKey = `${key}|${JSON.stringify(args[0] ?? null)}`;

    const run = useCallback(
      async (signal?: AbortSignal) => {
        setState((s) => ({ ...s, loading: true, error: undefined }));
        try {
          const callArgs = [{ ...(argsRef.current[0] ?? {}), signal }] as unknown as CallArgs<E, K>;
          const data = await api(key, ...callArgs);
          if (!signal?.aborted) setState({ data, error: undefined, loading: false });
        } catch (error) {
          if (signal?.aborted) return;
          setState((s) => ({ ...s, error: error as Error, loading: false }));
        }
      },
      // Refetch when the serialized options change; argsRef holds the latest values.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [key, depKey],
    );

    useEffect(() => {
      const controller = new AbortController();
      void run(controller.signal);
      return () => controller.abort();
    }, [run]);

    return { ...state, refetch: () => run() };
  }

  return { api, useApi };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
