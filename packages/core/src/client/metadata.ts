import { useLayoutEffect, useRef } from "preact/hooks";

export interface OpenGraph {
  title?: string;
  description?: string;
  url?: string;
  siteName?: string;
  /** Image URL, or several. */
  images?: string | string[];
  type?: string;
  locale?: string;
}

export interface TwitterCard {
  card?: "summary" | "summary_large_image" | "app" | "player";
  title?: string;
  description?: string;
  site?: string;
  creator?: string;
  images?: string | string[];
}

/**
 * Document metadata. Export it from a page as `export const metadata: Metadata = {...}`,
 * or set it at runtime with `useMetadata()`.
 */
export interface Metadata {
  /** Goes through the `titleTemplate` from `routes.ts`. `{ absolute }` skips the template. */
  title?: string | { absolute: string };
  description?: string;
  keywords?: string | string[];
  authors?: string | string[];
  /** `"noindex, nofollow"`, or `{ index: false, follow: true }`. */
  robots?: string | { index?: boolean; follow?: boolean };
  /** Canonical URL of the page. */
  canonical?: string;
  themeColor?: string;
  openGraph?: OpenGraph;
  twitter?: TwitterCard;
}

interface Layer {
  priority: number;
  order: number;
  metadata: Metadata;
}

const layers = new Map<symbol, Layer>();
let order = 0;
let titleTemplate = "%s";
let defaultTitle: string | undefined;

/** Clear every layer. Used between pages when prerendering. */
export function resetMetadata(): void {
  layers.clear();
}

/** Restore values: element → original content, or `null` when Thunder created it. */
const touched = new Map<Element, string | null>();

/** Set by `createRouter` from `titleTemplate` and `defaultTitle` in `routes.ts`. */
export function configureMetadata(options: { titleTemplate?: string; defaultTitle?: string }): void {
  titleTemplate = options.titleTemplate ?? "%s";
  defaultTitle = options.defaultTitle ?? (typeof document === "undefined" ? undefined : document.title);
}

/** Add or replace a metadata layer. Higher priority wins, then the newest layer. */
export function setMetadataLayer(id: symbol, metadata: Metadata, priority: number): void {
  const existing = layers.get(id);
  layers.set(id, { priority, order: existing?.order ?? order++, metadata });
  applyMetadata();
}

export function removeMetadataLayer(id: symbol): void {
  if (layers.delete(id)) applyMetadata();
}

/** Merge every layer, lowest priority first. */
export function resolveMetadata(): Metadata {
  const sorted = [...layers.values()].sort((a, b) => a.priority - b.priority || a.order - b.order);
  const out: Metadata = {};
  for (const { metadata } of sorted) {
    const { openGraph, twitter, ...rest } = metadata;
    Object.assign(out, stripUndefined(rest));
    if (openGraph) out.openGraph = { ...out.openGraph, ...stripUndefined(openGraph) };
    if (twitter) out.twitter = { ...out.twitter, ...stripUndefined(twitter) };
  }
  return out;
}

export function resolveTitle(title: Metadata["title"]): string | undefined {
  if (title === undefined) return defaultTitle;
  if (typeof title === "object") return title.absolute;
  return titleTemplate.replace("%s", title);
}

function applyMetadata(): void {
  if (typeof document === "undefined") return;
  const meta = resolveMetadata();

  const title = resolveTitle(meta.title);
  if (title !== undefined) document.title = title;

  setMeta("name", "description", meta.description);
  setMeta("name", "keywords", list(meta.keywords));
  setMeta("name", "author", list(meta.authors));
  setMeta("name", "robots", robots(meta.robots));
  setMeta("name", "theme-color", meta.themeColor);
  setLink("canonical", meta.canonical);

  const og = meta.openGraph ?? {};
  setMeta("property", "og:title", og.title);
  setMeta("property", "og:description", og.description);
  setMeta("property", "og:url", og.url);
  setMeta("property", "og:site_name", og.siteName);
  setMeta("property", "og:image", first(og.images));
  setMeta("property", "og:type", og.type);
  setMeta("property", "og:locale", og.locale);

  const tw = meta.twitter ?? {};
  setMeta("name", "twitter:card", tw.card);
  setMeta("name", "twitter:title", tw.title);
  setMeta("name", "twitter:description", tw.description);
  setMeta("name", "twitter:site", tw.site);
  setMeta("name", "twitter:creator", tw.creator);
  setMeta("name", "twitter:image", first(tw.images));
}

function setMeta(attr: "name" | "property", key: string, value: string | undefined): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (value === undefined) {
    if (el && touched.has(el)) restore(el, "content");
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
    touched.set(el, null);
  } else if (!touched.has(el)) {
    touched.set(el, el.getAttribute("content"));
  }
  el.setAttribute("content", value);
}

function setLink(rel: string, href: string | undefined): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (href === undefined) {
    if (el && touched.has(el)) restore(el, "href");
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
    touched.set(el, null);
  } else if (!touched.has(el)) {
    touched.set(el, el.getAttribute("href"));
  }
  el.setAttribute("href", href);
}

function restore(el: Element, attr: string): void {
  const original = touched.get(el);
  touched.delete(el);
  if (original === null || original === undefined) el.remove();
  else el.setAttribute(attr, original);
}

function list(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value.join(", ") : value;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function robots(value: Metadata["robots"]): string | undefined {
  if (value === undefined || typeof value === "string") return value;
  return [value.index === false ? "noindex" : "index", value.follow === false ? "nofollow" : "follow"].join(", ");
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** Priority of `export const metadata` and route titles. */
export const STATIC_PRIORITY = 0;
/** Priority of `useMetadata()`, so runtime values beat static ones. */
export const DYNAMIC_PRIORITY = 1;

/** Keep a metadata layer while the component is mounted. */
export function useMetadataLayer(metadata: Metadata, priority: number): void {
  const id = useRef<symbol>(undefined);
  id.current ??= Symbol("metadata");
  const key = JSON.stringify(metadata);

  // Prerendering runs no effects, so register while rendering.
  if (typeof window === "undefined") setMetadataLayer(id.current, metadata, priority);

  useLayoutEffect(() => {
    setMetadataLayer(id.current!, JSON.parse(key) as Metadata, priority);
  }, [key, priority]);

  useLayoutEffect(() => () => removeMetadataLayer(id.current!), []);
}

/**
 * Set metadata from data the page loaded, like `generateMetadata` in Next.js.
 * Removed when the component unmounts.
 *
 * ```tsx
 * const { data: user } = useApi("GET /users/:id", { params });
 * useMetadata({ title: user?.name, description: user?.email });
 * ```
 */
export function useMetadata(metadata: Metadata): void {
  useMetadataLayer(metadata, DYNAMIC_PRIORITY);
}

/* ---------- static HTML ---------- */

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export interface HeadTag {
  /** `name`, `property` or `rel` plus its value, so callers can drop duplicates. */
  key: { attr: "name" | "property" | "rel"; value: string } | { attr: "title" };
  html: string;
}

/**
 * The `<head>` tags for some metadata, for prerendered HTML. `siteUrl` and `path` fill in
 * `canonical` and `og:url` when the metadata does not set them.
 */
export function renderHead(metadata: Metadata, options: { siteUrl?: string; path?: string } = {}): HeadTag[] {
  const tags: HeadTag[] = [];
  const url = options.siteUrl && options.path ? `${options.siteUrl.replace(/\/+$/, "")}${options.path}` : undefined;
  const meta = (attr: "name" | "property", key: string, value: string | undefined) => {
    if (value !== undefined)
      tags.push({ key: { attr, value: key }, html: `<meta ${attr}="${key}" content="${escapeHtml(value)}">` });
  };

  const title = resolveTitle(metadata.title);
  if (title !== undefined) tags.push({ key: { attr: "title" }, html: `<title>${escapeHtml(title)}</title>` });
  meta("name", "description", metadata.description);
  meta("name", "keywords", list(metadata.keywords));
  meta("name", "author", list(metadata.authors));
  meta("name", "robots", robots(metadata.robots));
  meta("name", "theme-color", metadata.themeColor);
  const canonical = metadata.canonical ?? url;
  if (canonical) {
    tags.push({ key: { attr: "rel", value: "canonical" }, html: `<link rel="canonical" href="${escapeHtml(canonical)}">` });
  }

  const og = metadata.openGraph ?? {};
  meta("property", "og:title", og.title ?? title);
  meta("property", "og:description", og.description ?? metadata.description);
  meta("property", "og:url", og.url ?? url);
  meta("property", "og:site_name", og.siteName);
  meta("property", "og:image", first(og.images));
  meta("property", "og:type", og.type ?? "website");
  meta("property", "og:locale", og.locale);

  const tw = metadata.twitter ?? {};
  meta("name", "twitter:card", tw.card ?? (first(og.images) ? "summary_large_image" : undefined));
  meta("name", "twitter:title", tw.title);
  meta("name", "twitter:description", tw.description);
  meta("name", "twitter:site", tw.site);
  meta("name", "twitter:creator", tw.creator);
  meta("name", "twitter:image", first(tw.images));
  return tags;
}
