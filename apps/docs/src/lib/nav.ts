/** Sidebar order. Each slug maps to src/content/<slug>.md. */
export interface NavPage {
  slug: string;
  title: string;
}
export interface NavSection {
  title: string;
  pages: NavPage[];
}

export const nav: NavSection[] = [
  {
    title: "Getting started",
    pages: [
      { slug: "introduction", title: "Introduction" },
      { slug: "installation", title: "Installation" },
      { slug: "project-structure", title: "Project structure" },
    ],
  },
  {
    title: "Core concepts",
    pages: [
      { slug: "routing", title: "Routing: routes.ts" },
      { slug: "essentials", title: "Essentials: Link, Image, metadata" },
      { slug: "endpoints", title: "Endpoints: api/endpoints.ts" },
      { slug: "validation-and-errors", title: "Validation and errors" },
      { slug: "api-client", title: "Typed API client" },
      { slug: "database", title: "Database with Prisma" },
    ],
  },
  {
    title: "Design",
    pages: [{ slug: "golden-glass", title: "Golden Glass UI" }],
  },
  {
    title: "Quality",
    pages: [
      { slug: "testing", title: "Testing with Jest" },
      { slug: "linting", title: "Linting and type checks" },
    ],
  },
  {
    title: "Ship it",
    pages: [
      { slug: "deployment", title: "Deployment" },
      { slug: "reference", title: "API reference" },
    ],
  },
];

export const pages: NavPage[] = nav.flatMap((s) => s.pages);

/** Previous and next pages in sidebar order. */
export function neighbours(slug: string): { prev?: NavPage; next?: NavPage } {
  const i = pages.findIndex((p) => p.slug === slug);
  if (i < 0) return {};
  return { prev: pages[i - 1], next: pages[i + 1] };
}
