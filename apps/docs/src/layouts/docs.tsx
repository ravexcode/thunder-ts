import type { ComponentChildren } from "preact";
import { useLocation } from "@thunderts/core/client";
import { Backdrop, cx } from "@thunderts/ui";
import { SearchBox } from "../components/search";
import { nav } from "../lib/nav";

export default function DocsLayout({ children }: { children: ComponentChildren }) {
  const { path } = useLocation();
  const inDocs = path.startsWith("/docs/");

  return (
    <div class="relative min-h-screen">
      <Backdrop intensity={inDocs ? 0.45 : 1} />

      <header class="sticky top-4 z-30 px-4">
        <nav class="glass-subtle mx-auto flex h-14 max-w-6xl items-center gap-4 rounded-full pr-2 pl-5">
          <a href="/" class="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-white">
            <span class="grid size-7 place-items-center rounded-full bg-gradient-to-br from-gold-200 to-gold-500 text-sm text-ink-950 shadow-glow">
              ⚡
            </span>
            ThunderTS <span class="font-normal text-ink-400">Docs</span>
          </a>
          <div class="ml-auto hidden w-64 sm:block">{inDocs && <SearchBox />}</div>
          <a
            href="/docs/introduction"
            class={cx(
              "shrink-0 rounded-full px-4 py-1.5 text-sm transition",
              inDocs ? "bg-white text-ink-950" : "text-ink-300 hover:text-white",
              !inDocs && "ml-auto sm:ml-0",
            )}
          >
            Docs
          </a>
        </nav>
      </header>

      {inDocs ? (
        <div class="mx-auto grid max-w-6xl gap-6 px-4 pt-10 pb-24 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside class="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-auto">
            <nav aria-label="Docs" class="glass rounded-3xl p-4">
              {nav.map((section) => (
                <div key={section.title} class="mb-4 last:mb-0">
                  <p class="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.18em] text-gold-300 uppercase">
                    {section.title}
                  </p>
                  <ul>
                    {section.pages.map((page) => {
                      const href = `/docs/${page.slug}`;
                      const active = path === href;
                      return (
                        <li key={page.slug}>
                          <a
                            href={href}
                            aria-current={active ? "page" : undefined}
                            class={cx(
                              "block rounded-xl px-3 py-1.5 text-sm transition",
                              active ? "bg-white/10 font-medium text-white" : "text-ink-300 hover:bg-white/5 hover:text-white",
                            )}
                          >
                            {page.title}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
          <div class="min-w-0">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
