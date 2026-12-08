import { defineRoutes } from "@thunderts/core/client";
import DocsLayout from "./layouts/docs";

export default defineRoutes({
  layout: DocsLayout,
  titleTemplate: "%s · ThunderTS Docs",
  defaultTitle: "ThunderTS Docs",
  routes: [
    { path: "/", page: () => import("./pages/home"), title: "Home" },
    { path: "/docs/:slug", page: () => import("./pages/doc") },
  ],
  notFound: () => import("./pages/not-found"),
});
