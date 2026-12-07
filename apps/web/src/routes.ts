/**
 * Every frontend route lives here. Pages are lazy-loaded, one chunk each.
 * Params (`:id`) reach the page as `props.params`.
 */
import { defineRoutes } from "@thunderts/core/client";
import RootLayout from "./layouts/root";
import ErrorPage from "./pages/error";

export default defineRoutes({
  layout: RootLayout,
  error: ErrorPage,
  titleTemplate: "%s · ThunderTS",
  defaultTitle: "ThunderTS",
  routes: [
    { path: "/", page: () => import("./pages/home"), title: "Home" },
    { path: "/users", page: () => import("./pages/users/index"), title: "Users" },
    { path: "/users/:id", page: () => import("./pages/users/[id]"), title: "User" },
    { path: "/ui", page: () => import("./pages/ui"), title: "UI kit" },
  ],
  notFound: () => import("./pages/not-found"),
});
