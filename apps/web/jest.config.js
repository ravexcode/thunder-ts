import { preset } from "../../jest.preset.js";

export default {
  displayName: "web",
  ...preset({ environment: "jsdom" }),
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
};
