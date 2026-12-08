/**
 * Build-time prerendering: turns routes into static HTML that search engines and social
 * previews can read without running JavaScript. The `thunder()` Vite plugin calls this
 * after `vite build` when `prerender` is on.
 */
import prerender, { locationStub } from "preact-iso/prerender";
import { renderHead, resetMetadata, resolveMetadata, type HeadTag } from "./client/metadata.js";
import { createRouter, type RoutesConfig } from "./client/router.js";

export interface PrerenderedPage {
  path: string;
  /** Markup for the mount element. Ends with preact-iso's hydration marker. */
  html: string;
  head: HeadTag[];
  /** Same-site links found on the page. */
  links: string[];
}

/** Fill `:params` in a route pattern. */
export function fillPath(pattern: string, params: Record<string, string>): string {
  return (
    "/" +
    pattern
      .split("/")
      .filter(Boolean)
      .map((seg) => {
        const match = /^:([^*+?]+)[*+?]?$/.exec(seg);
        if (!match) return seg;
        const value = params[match[1]];
        if (value === undefined) {
          if (seg.endsWith("?") || seg.endsWith("*")) return "";
          throw new Error(`[thunderts] generateStaticParams for "${pattern}" is missing "${match[1]}"`);
        }
        return value.split("/").map(encodeURIComponent).join("/");
      })
      .filter(Boolean)
      .join("/")
  );
}

/** Every path to prerender: static routes plus `generateStaticParams` results. */
export async function collectPaths(config: RoutesConfig): Promise<string[]> {
  const paths = new Set<string>();
  for (const route of config.routes) {
    if (route.prerender === false) continue;
    const dynamic = /[:*]/.test(route.path);
    if (!dynamic) paths.add(route.path);
    else if (route.generateStaticParams) {
      for (const params of await route.generateStaticParams()) paths.add(fillPath(route.path, params));
    }
  }
  return [...paths];
}

/** Render one URL of the app to HTML and its `<head>` tags. */
export async function prerenderPage(
  config: RoutesConfig,
  path: string,
  options: { siteUrl?: string } = {},
): Promise<PrerenderedPage> {
  // Node gets a fake `location`. A DOM test environment already has one.
  if (typeof window === "undefined") locationStub(path);
  else history.replaceState(null, "", path);
  resetMetadata();
  const App = createRouter(config);
  const { html, links } = await prerender(<App />);
  const head = renderHead(resolveMetadata(), { siteUrl: options.siteUrl, path });
  return { path, html, head, links: [...(links ?? [])] };
}

/** Put prerendered markup and head tags into the built `index.html`. */
export function injectPage(template: string, page: Pick<PrerenderedPage, "html" | "head">, mountId = "app"): string {
  let out = template;
  for (const tag of page.head) {
    const key = tag.key;
    const pattern =
      key.attr === "title"
        ? /[ \t]*<title>[\s\S]*?<\/title>[ \t]*\r?\n?/i
        : key.attr === "rel"
          ? new RegExp(`[ \\t]*<link[^>]*\\brel="${key.value}"[^>]*>[ \\t]*\\r?\\n?`, "i")
          : new RegExp(
              `[ \\t]*<meta[^>]*\\b${key.attr}="${key.value.replace(/[.:]/g, "\\$&")}"[^>]*>[ \\t]*\\r?\\n?`,
              "i",
            );
    out = out.replace(pattern, "");
  }
  const head = page.head.map((t) => `    ${t.html}`).join("\n");
  out = out.replace(/<\/head>/i, `${head}\n  </head>`);
  const mount = new RegExp(`(<div[^>]*\\bid="${mountId}"[^>]*>)\\s*(</div>)`, "i");
  if (!mount.test(out)) throw new Error(`[thunderts] index.html has no empty <div id="${mountId}">`);
  return out.replace(mount, (_m, open: string, close: string) => `${open}${page.html}${close}`);
}

function xml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function sitemap(siteUrl: string, paths: string[]): string {
  const base = siteUrl.replace(/\/+$/, "");
  const urls = paths.map((p) => `  <url><loc>${xml(base + p)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(siteUrl?: string): string {
  const lines = ["User-agent: *", "Allow: /"];
  if (siteUrl) lines.push(`Sitemap: ${siteUrl.replace(/\/+$/, "")}/sitemap.xml`);
  return `${lines.join("\n")}\n`;
}
