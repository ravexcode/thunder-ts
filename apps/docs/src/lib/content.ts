import { pages } from "./nav";
import type { SearchDoc } from "./search";

// Vite inlines every markdown file at build time.
const files = import.meta.glob<string>("../content/*.md", { query: "?raw", import: "default", eager: true });

const bySlug = new Map<string, string>();
for (const [path, source] of Object.entries(files)) {
  bySlug.set(path.replace(/^.*\/(.+)\.md$/, "$1"), source);
}

export function getSource(slug: string): string | undefined {
  return bySlug.get(slug);
}

export const searchIndex: SearchDoc[] = pages.flatMap((p) => {
  const source = bySlug.get(p.slug);
  return source ? [{ slug: p.slug, title: p.title, source }] : [];
});
