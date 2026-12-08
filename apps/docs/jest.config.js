import { preset } from "../../jest.preset.js";

export default {
  displayName: "docs",
  ...preset({ environment: "jsdom" }),
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
};
