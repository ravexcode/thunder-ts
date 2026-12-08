import fs from "node:fs";
import path from "node:path";
import type { ResolvedConfig } from "vite";
import type { RoutesConfig } from "../client/router.js";
import type * as Core from "../prerender.js";

export interface PrerenderOptions {
  /** Module whose default export is the routes config. Default `src/routes.ts`. */
  routes?: string;
  /** Extra paths to render, e.g. pages only reachable through links. */
  paths?: string[];
  /** Id of the mount element in `index.html`. Default `app`. */
  mountId?: string;
}

/** Path to the HTML file a URL path is written to: `/docs/a` → `docs/a/index.html`. */
export function outputFile(outDir: string, urlPath: string): string {
  const clean = urlPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
  const file = path.resolve(outDir, clean, "index.html");
  if (!file.startsWith(path.resolve(outDir))) throw new Error(`[thunderts] Bad prerender path "${urlPath}"`);
  return file;
}

/**
 * Render every route to static HTML after `vite build`, with its title and meta tags in
 * `<head>`. Also writes `200.html` (the plain SPA shell for URLs that were not
 * prerendered), `404.html`, and `sitemap.xml` plus `robots.txt` when `siteUrl` is set.
 */
export async function prerenderApp(
  config: ResolvedConfig,
  options: PrerenderOptions,
  siteUrl: string | undefined,
): Promise<void> {
  const outDir = path.resolve(config.root, config.build.outDir);
  const shellFile = path.join(outDir, "index.html");
  if (!fs.existsSync(shellFile)) return;
  const shell = fs.readFileSync(shellFile, "utf8");

  const { createServer } = await import("vite");
  process.env.THUNDER_PRERENDERING = "1";
  const server = await createServer({
    root: config.root,
    configFile: config.configFile,
    mode: config.mode,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
  });

  try {
    const routesFile = path.resolve(config.root, options.routes ?? "src/routes.ts");
    const routes = ((await server.ssrLoadModule(routesFile)) as { default: RoutesConfig }).default;
    const core = (await server.ssrLoadModule("@thunderts/core/prerender")) as typeof Core;

    const paths = [...new Set([...(await core.collectPaths(routes)), ...(options.paths ?? [])])];
    const written: string[] = [];
    for (const urlPath of paths) {
      const page = await core.prerenderPage(routes, urlPath, { siteUrl });
      const file = outputFile(outDir, urlPath);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, core.injectPage(shell, page, options.mountId));
      written.push(urlPath);
    }

    // URLs that were not prerendered get the plain shell, so nothing is hydrated over the wrong page.
    fs.writeFileSync(path.join(outDir, "200.html"), shell);
    const missing = await core.prerenderPage(routes, "/__thunder_not_found__", { siteUrl });
    fs.writeFileSync(
      path.join(outDir, "404.html"),
      core.injectPage(shell, { ...missing, head: missing.head.filter((t) => t.key.attr !== "rel") }, options.mountId),
    );

    if (siteUrl) fs.writeFileSync(path.join(outDir, "sitemap.xml"), core.sitemap(siteUrl, written));
    const robots = path.join(outDir, "robots.txt");
    if (!fs.existsSync(robots)) fs.writeFileSync(robots, core.robotsTxt(siteUrl));

    config.logger.info(`\n⚡ ThunderTS prerendered ${written.length} page(s)${siteUrl ? ` for ${siteUrl}` : ""}`);
  } finally {
    await server.close();
    delete process.env.THUNDER_PRERENDERING;
  }
}
