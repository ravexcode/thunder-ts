import type { FormHTMLAttributes, TargetedSubmitEvent } from "preact";
import { useContext, useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { ThunderContext, keepScrollOnce } from "./navigation.js";

export interface FormProps extends Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "method"> {
  /**
   * A URL: submitting navigates there with the fields as the query string, like a search
   * form. A function: receives the form data, like a React form action.
   */
  action: string | ((data: FormData) => void | Promise<void>);
  /** URL actions: replace the history entry. Default `false`. */
  replace?: boolean;
  /** URL actions: scroll to the top. Default `true`. */
  scroll?: boolean;
  /** URL actions: load the target page's chunk on mount. Default `true`. */
  prefetch?: boolean;
}

/** Turn form fields into a query string. Files are skipped. */
export function formToQuery(data: FormData): string {
  const params = new URLSearchParams();
  for (const [key, value] of data.entries()) {
    if (typeof value === "string") params.append(key, value);
  }
  return params.toString();
}

/**
 * Form that navigates client-side, like `next/form`.
 *
 * ```tsx
 * <Form action="/search"><input name="q" /></Form>  // goes to /search?q=...
 * <Form action={async (data) => { await api("POST /users", { body: Object.fromEntries(data) }) }}>
 * ```
 */
export function Form({ action, replace, scroll, prefetch = true, onSubmit, ...rest }: FormProps) {
  const { route } = useLocation();
  const { prefetch: load } = useContext(ThunderContext);

  useEffect(() => {
    if (typeof action === "string" && prefetch) load(action);
  }, [action, prefetch, load]);

  function handleSubmit(e: TargetedSubmitEvent<HTMLFormElement>) {
    onSubmit?.(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form, e.submitter ?? undefined);

    if (typeof action === "function") {
      void Promise.resolve(action(data)).then(() => form.reset());
      return;
    }
    const query = formToQuery(data);
    const [path] = action.split("?");
    if (scroll === false) keepScrollOnce();
    route(query ? `${path}?${query}` : path, replace);
  }

  return <form {...rest} action={typeof action === "string" ? action : undefined} onSubmit={handleSubmit} />;
}
