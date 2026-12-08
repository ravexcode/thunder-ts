import { preset } from "../../jest.preset.js";

export default {
  displayName: "web",
  ...preset({ environment: "jsdom", autoImport: true }),
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
};
