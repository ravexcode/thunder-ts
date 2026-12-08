import { useEffect, useMemo, useRef } from "preact/hooks";
import { useMetadata, type PageProps } from "@thunderts/core/client";
import { Button } from "@thunderts/ui";
import { getSource } from "../lib/content";
import { describe, renderMarkdown } from "../lib/markdown";
import { neighbours, pages } from "../lib/nav";
import NotFound from "./not-found";

export default function DocPage({ params }: PageProps<{ slug: string }>) {
  const source = getSource(params.slug);
  const doc = useMemo(() => (source ? renderMarkdown(source) : undefined), [source]);
  const article = useRef<HTMLDivElement>(null);
  const { prev, next } = neighbours(params.slug);
  const navTitle = pages.find((p) => p.slug === params.slug)?.title;

  useMetadata({
    title: navTitle ?? doc?.title,
    description: source ? describe(source) : undefined,
    openGraph: { type: "article" },
  });

  // Copy buttons on code blocks.
  useEffect(() => {
    const el = article.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>(".code-copy");
      const code = button?.parentElement?.querySelector("code")?.textContent;
      if (!button || code == null) return;
      void navigator.clipboard.writeText(code).then(() => {
        button.textContent = "Copied";
        setTimeout(() => (button.textContent = "Copy"), 1500);
      });
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [doc]);

  if (!doc) return <NotFound />;

  return (
    <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_200px]">
      <article class="glass min-w-0 rounded-[var(--radius-glass)] px-6 py-10 sm:px-12">
        <h1 class="text-silver mb-8 text-4xl font-bold sm:text-5xl">{doc.title}</h1>
        <div ref={article} class="prose-glass" dangerouslySetInnerHTML={{ __html: doc.html }} />

        <nav class="mt-14 flex justify-between gap-4 border-t border-white/10 pt-6">
          {prev ? (
            <Button href={`/docs/${prev.slug}`} variant="glass" size="sm">
              ← {prev.title}
            </Button>
          ) : (
            <span />
          )}
          {next && (
            <Button href={`/docs/${next.slug}`} variant="glass" size="sm">
              {next.title} →
            </Button>
          )}
        </nav>
      </article>

      {doc.headings.length > 0 && (
        <aside class="hidden xl:block">
          <nav aria-label="On this page" class="sticky top-24 space-y-1 text-sm">
            <p class="pb-1 text-[11px] font-semibold tracking-[0.18em] text-gold-300 uppercase">On this page</p>
            {doc.headings.map((h) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                class={`block text-ink-400 transition hover:text-white ${h.depth === 3 ? "pl-3 text-xs" : ""}`}
              >
                {h.text}
              </a>
            ))}
          </nav>
        </aside>
      )}
    </div>
  );
}
