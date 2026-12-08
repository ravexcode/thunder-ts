/**
 * Every frontend route lives here. Pages are lazy-loaded, one chunk each.
 */
export default defineRoutes({
  titleTemplate: "%s · ThunderTS",
  defaultTitle: "ThunderTS",
  routes: [{ path: "/", page: () => import("./pages/home"), title: "Clicker" }],
});
