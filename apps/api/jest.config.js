import { preset } from "../../jest.preset.js";

export default {
  displayName: "api",
  ...preset(),
  setupFiles: ["<rootDir>/test/env.ts"],
  globalSetup: "<rootDir>/test/global-setup.ts",
};
