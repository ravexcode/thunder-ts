import type { PluginOption, UserConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";

export interface ThunderViteOptions {
  /** Backend URL that `/api` is proxied to in dev. Default `http://localhost:3001`. */
  apiTarget?: string;
  /** API prefix. Default `/api`. */
  apiPrefix?: string;
  /** Dev server port. Default 3000. */
  port?: number;
  /** Turn Tailwind off. Default `true`. */
  tailwind?: boolean;
}

/**
 * All the Vite wiring a ThunderTS frontend needs: Preact, Tailwind and the `/api` proxy.
 *
 * ```ts
 * export default defineConfig({ plugins: [thunder()] });
 * ```
 */
export function thunder(options: ThunderViteOptions = {}): PluginOption[] {
  const apiPrefix = options.apiPrefix ?? "/api";
  const apiTarget = options.apiTarget ?? process.env.THUNDER_API_URL ?? "http://localhost:3001";

  return [
    preact(),
    options.tailwind === false ? null : tailwindcss(),
    {
      name: "thunderts",
      config(): UserConfig {
        return {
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
