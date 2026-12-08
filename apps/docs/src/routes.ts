import { defineRoutes } from "@thunderts/core/client";
import DocsLayout from "./layouts/docs";
import { pages } from "./lib/nav";

export default defineRoutes({
  layout: DocsLayout,
  titleTemplate: "%s · ThunderTS Docs",
  defaultTitle: "ThunderTS Docs",
  metadata: {
    description: "Documentation for ThunderTS, the full-stack TypeScript framework: Preact, Tailwind, Fastify and Prisma.",
    openGraph: { siteName: "ThunderTS Docs" },
  },
  routes: [
    { path: "/", page: () => import("./pages/home"), metadata: { title: { absolute: "ThunderTS Docs" } } },
    {
      path: "/docs/:slug",
      page: () => import("./pages/doc"),
      // Prerender every page in the sidebar at build time.
      generateStaticParams: () => pages.map((p) => ({ slug: p.slug })),
    },
  ],
  notFound: () => import("./pages/not-found"),
});
