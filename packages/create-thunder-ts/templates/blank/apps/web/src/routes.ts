/**
 * Every frontend route lives here. Pages are lazy-loaded, one chunk each.
 * Params (`:id`) reach the page as `props.params`.
 */
export default defineRoutes({
  titleTemplate: "%s · ThunderTS",
  defaultTitle: "ThunderTS",
  routes: [{ path: "/", page: () => import("./pages/home"), title: "Home" }],
});
