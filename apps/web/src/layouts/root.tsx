import type { ComponentChildren } from "preact";
import { useLocation } from "@thunderts/core/client";
import { Backdrop, cx, Watermark } from "@thunderts/ui";

const nav = [
  { href: "/", label: "Home" },
  { href: "/users", label: "Users" },
  { href: "/ui", label: "UI kit" },
];

export default function RootLayout({ children }: { children: ComponentChildren }) {
  const { path } = useLocation();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div class="relative flex min-h-screen flex-col">
      <Backdrop />

      <header class="sticky top-4 z-20 px-4">
        <nav class="glass-subtle mx-auto flex h-14 max-w-3xl items-center justify-between rounded-full pr-2 pl-5">
          <a href="/" class="flex items-center gap-2 font-semibold tracking-tight">
            <span class="grid size-7 place-items-center rounded-full bg-gradient-to-br from-gold-200 to-gold-500 text-sm text-ink-950 shadow-glow">
              ⚡
            </span>
            <span class="text-white">ThunderTS</span>
          </a>
          <div class="flex gap-1">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                class={cx(
                  "rounded-full px-4 py-1.5 text-sm transition",
                  isActive(item.href) ? "bg-white text-ink-950" : "text-ink-300 hover:text-white",
                )}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-6 pt-20 pb-24">{children}</main>

      <footer class="relative">
        <Watermark text="ThunderTS" />
        <div class="absolute inset-x-0 bottom-6 flex justify-center gap-3 text-xs text-ink-400">
          <span>© {new Date().getFullYear()} ThunderTS</span>
          <span>•</span>
          <span>Preact · Tailwind · Fastify · Prisma</span>
          <span>•</span>
          <span class="text-gold-300">Golden Glass</span>
        </div>
      </footer>
    </div>
  );
}
