import { preset } from "../../jest.preset.js";

export default {
  displayName: "docs",
  ...preset({ environment: "jsdom", autoImport: true }),
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
};
