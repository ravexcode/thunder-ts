/** Runs every workspace's tests: `pnpm test`. */
/** @type {import("jest").Config} */
export default {
  projects: ["<rootDir>/packages/core", "<rootDir>/apps/api", "<rootDir>/apps/web"],
};
