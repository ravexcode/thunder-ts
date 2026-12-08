/** Runs every workspace's tests: `pnpm test`. */
/** @type {import("jest").Config} */
export default {
  projects: ["<rootDir>/packages/core", "<rootDir>/packages/create-thunder-ts", "<rootDir>/apps/api", "<rootDir>/apps/web", "<rootDir>/apps/docs"],
};
