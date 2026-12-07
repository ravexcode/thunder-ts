import type { ComponentChildren } from "preact";
import { useLocation } from "@thunderts/core/client";
import { cx } from "../lib/cx";

const nav = [
  { href: "/", label: "Home" },
  { href: "/users", label: "Users" },
  { href: "/ui", label: "UI kit" },
];

export default function RootLayout({ children }: { children: ComponentChildren }) {
  const { path } = useLocation();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div class="flex min-h-screen flex-col">
      <header class="sticky top-0 z-10 border-b border-ink-800 bg-ink-950/80 backdrop-blur">
        <nav class="mx-auto flex h-16 max-w-5xl items-center gap-8 px-6">
          <a href="/" class="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span class="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-gold-300 to-gold-600 text-ink-950 shadow-glow">
              ⚡
            </span>
            <span class="text-gold-gradient">ThunderTS</span>
          </a>
          <div class="flex gap-1">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                class={cx(
                  "rounded-md px-3 py-1.5 text-sm transition",
                  isActive(item.href) ? "bg-ink-800 text-gold-300" : "text-ink-400 hover:text-ink-100",
                )}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-6 py-12">{children}</main>

      <footer class="border-t border-ink-800">
        <div class="mx-auto flex max-w-5xl items-center justify-between px-6 py-6 text-xs text-ink-500">
          <span>
            Built with <span class="text-gold-400">ThunderTS</span>: Preact · Tailwind · Fastify · Prisma
          </span>
          <span>Golden Dark template</span>
        </div>
      </footer>
    </div>
  );
}
