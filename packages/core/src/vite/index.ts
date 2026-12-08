import { resolve } from "node:path";
import type { PluginOption, ResolvedConfig, UserConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { type AutoImporter, createAutoImporter } from "../auto-imports.js";
import { type PrerenderOptions, prerenderApp } from "./prerender.js";

export type { PrerenderOptions } from "./prerender.js";

export interface ThunderViteOptions {
  /** Backend URL that `/api` is proxied to in dev. Default `http://localhost:3001`. */
  apiTarget?: string;
  /** API prefix. Default `/api`. */
  apiPrefix?: string;
  /** Dev server port. Default 3000. */
  port?: number;
  /** Turn Tailwind off. Default `true`. */
  tailwind?: boolean;
  /**
   * Use Preact hooks, framework components (`Link`, `ThunderImage`...) and `@thunderts/ui`
   * without importing them. Writes `thunder-env.d.ts` for the types. Default `true`.
   */
  autoImport?: boolean;
  /**
   * Render every route to static HTML after `vite build`, for SEO and link previews.
   * Default `true`. Dynamic routes need `generateStaticParams` in `routes.ts`.
   */
  prerender?: boolean | PrerenderOptions;
  /**
   * Public URL of the site, e.g. `https://docs.example.com`. Used for canonical links,
   * `og:url` and `sitemap.xml`. Defaults to `THUNDER_SITE_URL`, then Vercel's production URL.
   */
  siteUrl?: string;
  /** Import alias for `src/`. Default `"@"`, so `@/lib/api` is `src/lib/api`. `false` turns it off. */
  alias?: string | false;
}

/**
 * All the Vite wiring a ThunderTS frontend needs: Preact, Tailwind, the `/api` proxy,
 * auto-imports, the `@/` alias and `THUNDER_PUBLIC_` env variables.
 *
 * ```ts
 * export default defineConfig({ plugins: [thunder()] });
 * ```
 */
export function thunder(options: ThunderViteOptions = {}): PluginOption[] {
  const apiPrefix = options.apiPrefix ?? "/api";
  const apiTarget = options.apiTarget ?? process.env.THUNDER_API_URL ?? "http://localhost:3001";

  const alias = options.alias ?? "@";
  let importer: AutoImporter | undefined;
  let resolved: ResolvedConfig | undefined;
  const prerender = options.prerender === false ? undefined : options.prerender === true ? {} : (options.prerender ?? {});
  const siteUrl =
    options.siteUrl ??
    process.env.THUNDER_SITE_URL ??
    // Vercel sets this during builds.
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);

  return [
    options.autoImport === false
      ? null
      : {
          name: "thunderts:auto-import",
          enforce: "pre",
          async configResolved(config) {
            importer = createAutoImporter({ root: config.root });
            await importer.writeDeclarations();
          },
          transform(code, id) {
            const out = importer?.transform(code, id);
            // Imports are added on line 1 only, so `map: null` keeps the mappings.
            return out ? { code: out.code, map: null } : null;
          },
        },
    prerender
      ? {
          name: "thunderts:prerender",
          apply: "build",
          configResolved(config) {
            resolved = config;
          },
          async closeBundle() {
            // Only the client build, never the dev server started for prerendering.
            if (!resolved || resolved.build.ssr || process.env.THUNDER_PRERENDERING) return;
            await prerenderApp(resolved, prerender, siteUrl);
          },
        }
      : null,
    preact(),
    options.tailwind === false ? null : tailwindcss(),
    {
      name: "thunderts",
      config(user): UserConfig {
        const root = resolve(user.root ?? process.cwd());
        return {
          // Like NEXT_PUBLIC_: only these variables reach browser code, via import.meta.env.
          envPrefix: ["VITE_", "THUNDER_PUBLIC_"],
          resolve: alias === false ? undefined : { alias: { [`${alias}/`]: `${resolve(root, "src")}/` } },
          server: {
            port: options.port ?? 3000,
            proxy: { [apiPrefix]: { target: apiTarget, changeOrigin: true } },
          },
          preview: {
            port: options.port ?? 3000,
            proxy: { [apiPrefix]: { target: apiTarget, changeOrigin: true } },
          },
        };
      },
    },
  ];
}

export default thunder;
